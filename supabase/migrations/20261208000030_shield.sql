-- =============================================================================
-- 0030 — Bouclier : pièges (honeypots), clé d'API piège, bannissement automatique
--
-- security_events : tout ce que les pièges et les limites d'usage observent (empreinte de l'IP seulement).
-- security_bans   : réseaux bannis temporairement (empreinte HMAC de l'IP, jamais l'IP en clair).
-- Tables réservées au serveur : RLS activée, aucune règle d'accès, aucun droit pour anon / authenticated.
-- =============================================================================

create table if not exists public.security_events (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  ip_hash text not null,
  kind text not null check (kind in ('honeypot', 'canary_key', 'trap_login', 'labyrinth', 'rate_limited', 'banned_request', 'bot_form')),
  path text,
  detail jsonb not null default '{}'::jsonb
);
create index if not exists security_events_ip_at on public.security_events (ip_hash, at desc);
create index if not exists security_events_at on public.security_events (at desc);

create table if not exists public.security_bans (
  ip_hash text primary key,
  until timestamptz not null,
  reason text not null,
  hits integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.security_events enable row level security;
alter table public.security_bans enable row level security;
revoke all on public.security_events, public.security_bans from anon, authenticated;

-- Enregistre un fait et, si demandé, bannit (ou prolonge le bannissement : on garde la date la plus lointaine).
-- Renvoie le nombre de déclenchements de ce réseau (sert à plafonner le coût des pièges lents).
create or replace function public.shield_trip(p_ip_hash text, p_kind text, p_path text, p_detail jsonb, p_ban_minutes integer)
returns integer
language plpgsql security definer set search_path = ''
as $$
declare h int;
begin
  insert into public.security_events (ip_hash, kind, path, detail)
  values (p_ip_hash, p_kind, left(p_path, 300), coalesce(p_detail, '{}'::jsonb));
  if p_ban_minutes > 0 then
    insert into public.security_bans (ip_hash, until, reason)
    values (p_ip_hash, now() + make_interval(mins => p_ban_minutes), p_kind)
    on conflict (ip_hash) do update
      set until = greatest(public.security_bans.until, excluded.until),
          reason = excluded.reason,
          hits = public.security_bans.hits + 1,
          updated_at = now();
  end if;
  select count(*) into h from public.security_events where ip_hash = p_ip_hash and at > now() - interval '24 hours';
  return h;
end;
$$;

-- Bannissement automatique après des dépassements répétés des limites d'usage (essais en rafale).
create or replace function public.shield_rate_limited(p_ip_hash text, p_path text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare n int;
begin
  insert into public.security_events (ip_hash, kind, path) values (p_ip_hash, 'rate_limited', left(p_path, 300));
  select count(*) into n from public.security_events
   where ip_hash = p_ip_hash and kind = 'rate_limited' and at > now() - interval '10 minutes';
  if n >= 30 then
    perform public.shield_trip(p_ip_hash, 'rate_limited', p_path, jsonb_build_object('count_10min', n), 60);
  end if;
end;
$$;

create or replace function public.shield_is_banned(p_ip_hash text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.security_bans where ip_hash = p_ip_hash and until > now());
$$;

revoke all on function public.shield_trip(text, text, text, jsonb, integer) from public, anon, authenticated;
revoke all on function public.shield_rate_limited(text, text) from public, anon, authenticated;
revoke all on function public.shield_is_banned(text) from public, anon, authenticated;
grant execute on function public.shield_trip(text, text, text, jsonb, integer) to service_role;
grant execute on function public.shield_rate_limited(text, text) to service_role;
grant execute on function public.shield_is_banned(text) to service_role;

-- Purge : événements 90 jours, bannissements expirés depuis 30 jours.
create or replace function private.purge_shield()
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  delete from public.security_events where at < now() - interval '90 days';
  delete from public.security_bans where until < now() - interval '30 days';
end;
$$;
revoke all on function private.purge_shield() from public, anon, authenticated;

do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.unschedule(jobid) from cron.job where jobname = 'sentinelle-purge-shield';
    perform cron.schedule('sentinelle-purge-shield', '45 3 * * *', 'select private.purge_shield()');
  end if;
exception when others then
  raise notice 'pg_cron indisponible (%), purge à planifier : select private.purge_shield()', sqlerrm;
end $$;

-- -----------------------------------------------------------------------------
-- Liste noire de réseaux (VPN, Tor, hébergeurs de serveurs, réseaux abusifs)
-- Vérifiée sur les chemins sensibles seulement. L'IP n'est jamais stockée : elle est comparée puis oubliée.
-- -----------------------------------------------------------------------------
create table if not exists public.network_blocklist (
  cidr cidr primary key,
  source text not null,              -- ex. 'tor-exit', 'vpn-public-list', 'manuel'
  reason text not null default 'vpn',
  expires_at timestamptz,            -- null = jusqu'à la prochaine mise à jour de la source
  created_at timestamptz not null default now()
);
create index if not exists network_blocklist_gist on public.network_blocklist using gist (cidr inet_ops);
alter table public.network_blocklist enable row level security;
revoke all on public.network_blocklist from anon, authenticated;

create or replace function public.shield_network_blocked(p_ip text)
returns boolean
language plpgsql stable security definer set search_path = ''
as $$
declare a inet;
begin
  begin
    a := p_ip::inet;
  exception when others then
    return false;
  end;
  return exists (
    select 1 from public.network_blocklist b
    where b.cidr >>= a and (b.expires_at is null or b.expires_at > now())
  );
end;
$$;
revoke all on function public.shield_network_blocked(text) from public, anon, authenticated;
grant execute on function public.shield_network_blocked(text) to service_role;
