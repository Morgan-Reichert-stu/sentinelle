-- =============================================================================
-- 0024 — SÉCURITÉ DES COMPTES
--   1. Limites d'usage partagées entre serveurs (connexion, inscription, recherches publiques)
--   2. Appareils connectés : alerte « nouvelle connexion », liste, révocation
--   3. Téléphone de confiance associé par QR code (sans SMS)
-- Tables réservées au serveur, sauf la lecture de ses propres appareils.
-- =============================================================================

-- 1. Limites d'usage : fenêtre fixe par clé (ex. « login-code:ip:1.2.3.4 »)
create table public.rate_limits (
  key           text primary key,
  window_start  timestamptz not null default now(),
  hits          int not null default 0
);
alter table public.rate_limits enable row level security;
-- Aucune politique : serveur uniquement.

-- Compte un essai et dit s'il dépasse la limite (atomique, sans course entre deux requêtes)
create or replace function public.hit_rate_limit(p_key text, p_window_seconds int, p_max int)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hits int;
begin
  insert into public.rate_limits as r (key, window_start, hits)
  values (p_key, now(), 1)
  on conflict (key) do update
    set hits = case when r.window_start < now() - make_interval(secs => p_window_seconds) then 1 else r.hits + 1 end,
        window_start = case when r.window_start < now() - make_interval(secs => p_window_seconds) then now() else r.window_start end
  returning hits into v_hits;
  -- Ménage occasionnel des fenêtres anciennes
  if random() < 0.01 then
    delete from public.rate_limits where window_start < now() - interval '1 day';
  end if;
  return v_hits > p_max;
end;
$$;
revoke all on function public.hit_rate_limit(text, int, int) from public, anon, authenticated;
grant execute on function public.hit_rate_limit(text, int, int) to service_role;

-- 2. Appareils : identifiés par un cookie aléatoire (seule son empreinte est stockée)
create table public.user_devices (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users (id) on delete cascade,
  device_hash     text not null,
  label           text not null,          -- « Chrome sur Windows »
  ip_prefix       text,                   -- adresse tronquée (/24) : jamais l'adresse complète
  session_id      uuid,                   -- session Supabase en cours sur cet appareil (pour la couper)
  trusted_phone   boolean not null default false,
  first_seen_at   timestamptz not null default now(),
  last_seen_at    timestamptz not null default now(),
  revoked_at      timestamptz,
  unique (user_id, device_hash)
);
create index on public.user_devices (user_id, last_seen_at desc);
alter table public.user_devices enable row level security;
create policy "Chacun voit ses appareils" on public.user_devices for select to authenticated using (user_id = auth.uid());

-- Couper une session précise (appareil révoqué) : ses jetons de renouvellement disparaissent avec elle
create or replace function public.revoke_auth_session(p_user uuid, p_session uuid)
returns void
language sql
security definer
set search_path = public, auth
as $$
  delete from auth.sessions where id = p_session and user_id = p_user;
$$;
revoke all on function public.revoke_auth_session(uuid, uuid) from public, anon, authenticated;
grant execute on function public.revoke_auth_session(uuid, uuid) to service_role;

-- 3. Liens d'association du téléphone (QR code) : empreinte du jeton, 10 minutes, usage unique
create table public.device_links (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  member_id   uuid not null references public.organization_members (id) on delete cascade,
  token_hash  text not null unique,
  expires_at  timestamptz not null,
  used_at     timestamptz,
  device_id   uuid references public.user_devices (id) on delete set null,
  created_at  timestamptz not null default now()
);
alter table public.device_links enable row level security;
-- Aucune politique : serveur uniquement.

-- Méthode du téléphone de confiance : appareil associé par QR code, ou SMS
alter table public.organization_members
  add column phone_method text check (phone_method in ('device', 'sms'));
update public.organization_members set phone_method = 'sms' where phone_verified_at is not null and phone_method is null;
