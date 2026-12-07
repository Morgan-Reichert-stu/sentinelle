-- =============================================================================
-- 0031 — Console d'équipe Sentinelle (administration, modération, robots, signalements de bugs)
--
-- staff_members     : personnes de l'équipe Sentinelle (admin / moderator / support). Rien à voir avec les
--                     membres d'une entreprise (organization_members).
-- org_sanctions     : avertissement, réseau restreint, suspension, bannissement d'une entreprise.
-- moderation_flags  : signalements à examiner (robots, équipe, utilisateurs). Un robot ne recrée jamais
--                     un signalement déjà ouvert (index unique partiel sur (rule, organization_id)).
-- bug_reports       : « Signaler un problème » en un clic. AUCUN identifiant de personne, AUCUNE adresse :
--                     l'entreprise n'est jointe que si la personne coche « Je peux être recontacté ».
-- staff_audit       : chaque consultation d'un dossier et chaque action de l'équipe.
--
-- Toutes ces tables sont réservées au serveur : RLS activée, aucune règle d'accès, aucun droit pour
-- anon / authenticated. Le serveur passe par le client admin APRÈS avoir vérifié le rôle d'équipe
-- (src/core/staff/staff.ts, requireStaff).
-- =============================================================================

create extension if not exists pg_trgm with schema extensions;

-- Niveaux ordonnés : support < moderator < admin < superadmin (matrice : src/core/staff/permissions.ts)
create table if not exists public.staff_members (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  role        text not null check (role in ('support', 'moderator', 'admin', 'superadmin')),
  created_at  timestamptz not null default now(),
  created_by  uuid references auth.users (id) on delete set null,
  last_seen   timestamptz,          -- session d'équipe inactive > 30 min : refusée (nouveau code TOTP)
  step_up_at  timestamptz           -- dernier code TOTP redemandé (actions à fort impact : < 5 min)
);

-- Double validation (« quatre yeux ») : bannissement définitif, coupure générale, changement de rôle sensible.
create table if not exists public.staff_pending_actions (
  id            uuid primary key default gen_random_uuid(),
  action        text not null,
  target_type   text,
  target_id     text,
  payload       jsonb not null default '{}'::jsonb,
  summary       text not null,
  requested_by  uuid references auth.users (id) on delete set null,
  requested_at  timestamptz not null default now(),
  expires_at    timestamptz not null default now() + interval '24 hours',
  status        text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'expired')),
  decided_by    uuid references auth.users (id) on delete set null,
  decided_at    timestamptz,
  constraint staff_pending_four_eyes check (decided_by is null or decided_by is distinct from requested_by)
);
create index if not exists staff_pending_status on public.staff_pending_actions (status, requested_at desc);

-- Annonces (bandeau) : public, console, partenaires ou une entreprise précise ('org:<uuid>')
create table if not exists public.announcements (
  id            uuid primary key default gen_random_uuid(),
  audience      text not null check (audience in ('public', 'console', 'partners') or audience ~ '^org:[0-9a-f-]{36}$'),
  tone          text not null default 'info' check (tone in ('info', 'warning', 'incident')),
  title         text not null check (char_length(title) between 3 and 140),
  body          text check (char_length(body) <= 2000),
  starts_at     timestamptz not null default now(),
  ends_at       timestamptz,
  created_by    uuid references auth.users (id) on delete set null,
  created_at    timestamptz not null default now(),
  template_key  text
);
create index if not exists announcements_active on public.announcements (audience, starts_at desc);

-- Fonctions activables et coupe-circuits
create table if not exists public.feature_flags (
  key         text primary key check (key ~ '^[a-z0-9_]{2,40}$'),
  enabled     boolean not null default true,
  message     text check (char_length(message) <= 300),
  updated_by  uuid references auth.users (id) on delete set null,
  updated_at  timestamptz not null default now()
);
insert into public.feature_flags (key, enabled, message) values
  ('signup', true, 'Les inscriptions sont momentanément fermées. Réessayez dans quelques heures.'),
  ('partner_signup', true, 'Les inscriptions des partenaires sont momentanément fermées.'),
  ('api_v1', true, 'L''API est momentanément indisponible.'),
  ('public_check', true, 'La vérification publique est momentanément indisponible.'),
  ('threat_reports', true, 'Les signalements à la base de menaces sont momentanément suspendus.'),
  ('verification_requests', true, 'Les demandes de confirmation sont momentanément suspendues.'),
  ('badge', true, 'Le badge est momentanément indisponible.'),
  ('integrations_webhooks', true, 'La réception des données des connecteurs est momentanément suspendue.'),
  ('newsletter', true, 'L''inscription à la lettre est momentanément fermée.'),
  ('assistant', true, 'L''assistant est momentanément indisponible.'),
  ('global_readonly', false, 'Sentinelle est en lecture seule pendant une opération de maintenance. Vos données sont intactes.')
on conflict (key) do nothing;

create table if not exists public.org_sanctions (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid not null references public.organizations (id) on delete cascade,
  kind             text not null check (kind in ('warning', 'network_restricted', 'suspended', 'banned')),
  reason           text not null check (char_length(reason) between 3 and 2000),
  created_by       uuid references auth.users (id) on delete set null,
  created_at       timestamptz not null default now(),
  expires_at       timestamptz,
  lifted_at        timestamptz,
  lifted_by        uuid references auth.users (id) on delete set null
);
create index if not exists org_sanctions_org_active on public.org_sanctions (organization_id, created_at desc) where lifted_at is null;

create table if not exists public.moderation_flags (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid references public.organizations (id) on delete cascade,
  source           text not null check (source in ('bot', 'staff', 'user')),
  rule             text not null,
  severity         text not null check (severity in ('low', 'medium', 'high')),
  title            text not null,
  detail           jsonb not null default '{}'::jsonb,
  status           text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  created_at       timestamptz not null default now(),
  resolved_by      uuid references auth.users (id) on delete set null,
  resolved_at      timestamptz,
  resolution       text
);
-- Un seul signalement OUVERT par règle et par entreprise (null = signalement global, une seule fois aussi)
create unique index if not exists moderation_flags_open_unique
  on public.moderation_flags (rule, organization_id) nulls not distinct where status = 'open';
create index if not exists moderation_flags_status_created on public.moderation_flags (status, created_at desc);
create index if not exists moderation_flags_org on public.moderation_flags (organization_id, created_at desc);

create table if not exists public.bug_reports (
  id               uuid primary key default gen_random_uuid(),
  created_at       timestamptz not null default now(),
  route            text,
  message          text,
  error            jsonb,
  breadcrumbs      jsonb not null default '[]'::jsonb,
  context          jsonb not null default '{}'::jsonb,
  organization_id  uuid references public.organizations (id) on delete set null,
  status           text not null default 'new' check (status in ('new', 'triaged', 'fixed', 'wontfix')),
  staff_note       text
);
create index if not exists bug_reports_status_created on public.bug_reports (status, created_at desc);
create index if not exists bug_reports_created on public.bug_reports (created_at desc);

create table if not exists public.staff_audit (
  id              bigint generated always as identity primary key,
  staff_user_id   uuid references auth.users (id) on delete set null,
  action          text not null,
  target_type     text,
  target_id       text,
  detail          jsonb not null default '{}'::jsonb,
  at              timestamptz not null default now()
);
create index if not exists staff_audit_at on public.staff_audit (at desc);
create index if not exists staff_audit_target on public.staff_audit (target_type, target_id, at desc);

alter table public.staff_members          enable row level security;
alter table public.org_sanctions          enable row level security;
alter table public.moderation_flags       enable row level security;
alter table public.bug_reports            enable row level security;
alter table public.staff_audit            enable row level security;
alter table public.staff_pending_actions  enable row level security;
alter table public.announcements          enable row level security;
alter table public.feature_flags          enable row level security;
revoke all on public.staff_members, public.org_sanctions, public.moderation_flags, public.bug_reports, public.staff_audit,
  public.staff_pending_actions, public.announcements, public.feature_flags
  from anon, authenticated;

-- Journal de l'équipe en AJOUT SEUL : ni modification ni suppression, même par le serveur.
-- Seule la purge planifiée (private.purge_staff) peut supprimer les lignes de plus de 3 ans.
revoke update, delete, truncate on public.staff_audit from service_role;
create or replace function private.staff_audit_append_only()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  if tg_op = 'DELETE' and current_setting('sentinelle.staff_purge', true) = 'on' then
    return old;
  end if;
  raise exception 'staff_audit est en ajout seul (% interdit)', tg_op;
end;
$$;
drop trigger if exists staff_audit_append_only on public.staff_audit;
create trigger staff_audit_append_only before update or delete on public.staff_audit
  for each row execute function private.staff_audit_append_only();

-- Index utiles aux vues transverses de la console (journaux de toutes les entreprises, robots)
create index if not exists audit_logs_created_at on public.audit_logs (created_at desc);
create index if not exists events_created_at on public.events (created_at desc);
create index if not exists reputation_reports_created_at on public.reputation_reports (created_at desc);
create index if not exists partner_portfolios_partner_created on public.partner_portfolios (partner_org_id, created_at desc);
create index if not exists organizations_created_at on public.organizations (created_at desc);
create index if not exists organizations_name_trgm on public.organizations using gin (lower(name) extensions.gin_trgm_ops);

-- -----------------------------------------------------------------------------
-- Vue d'ensemble du réseau (une seule requête, paginée) — serveur seulement
-- -----------------------------------------------------------------------------
create or replace function public.staff_org_overview(
  p_search text default null, p_level int default null, p_kind text default null,
  p_sanctioned boolean default null, p_limit int default 50, p_offset int default 0
)
returns table (
  id uuid, name text, siren text, kind text, certification_level int, partner_status text, created_at timestamptz,
  members bigint, sponsor_id uuid, sponsor_name text, sanction text, relationships bigint, total bigint
)
language sql stable security definer set search_path = ''
as $$
  with base as (
    select o.*,
      (select s.kind from public.org_sanctions s
        where s.organization_id = o.id and s.lifted_at is null and (s.expires_at is null or s.expires_at > now())
        order by case s.kind when 'banned' then 4 when 'suspended' then 3 when 'network_restricted' then 2 else 1 end desc
        limit 1) as active_sanction
    from public.organizations o
    where (p_search is null or p_search = ''
           or o.name ilike '%' || p_search || '%'
           or o.siren = regexp_replace(p_search, '\D', '', 'g')
           or exists (select 1 from unnest(o.email_domains) d where d ilike '%' || p_search || '%'))
      and (p_level is null or o.certification_level = p_level)
      and (p_kind is null or o.kind = p_kind)
  ), filtered as (
    select * from base
    where p_sanctioned is null or (p_sanctioned and active_sanction is not null) or (not p_sanctioned and active_sanction is null)
  )
  select f.id, f.name, f.siren, f.kind, f.certification_level, f.partner_status, f.created_at,
    (select count(*) from public.organization_members m where m.organization_id = f.id and m.is_active),
    sp.partner_org_id, sp.partner_name,
    f.active_sanction,
    (select count(*) from public.org_relationships r where r.status = 'active' and (r.customer_org_id = f.id or r.supplier_org_id = f.id)),
    count(*) over ()
  from filtered f
  left join lateral (
    select p.partner_org_id, po.name as partner_name
    from public.partner_portfolios p join public.organizations po on po.id = p.partner_org_id
    where p.client_org_id = f.id and p.status = 'active'
    order by p.created_at limit 1
  ) sp on true
  order by f.created_at desc
  limit least(greatest(p_limit, 1), 200) offset greatest(p_offset, 0);
$$;

-- Partenaires → nombre de clients (actifs / en attente)
create or replace function public.staff_partner_clients()
returns table (partner_org_id uuid, partner_name text, kind text, active bigint, pending bigint)
language sql stable security definer set search_path = ''
as $$
  select p.partner_org_id, o.name, o.kind,
    count(*) filter (where p.status = 'active'),
    count(*) filter (where p.status in ('invited', 'pending'))
  from public.partner_portfolios p join public.organizations o on o.id = p.partner_org_id
  group by p.partner_org_id, o.name, o.kind
  order by 4 desc, 2
  limit 200;
$$;

-- Organisations par niveau
create or replace function public.staff_levels()
returns table (certification_level int, n bigint)
language sql stable security definer set search_path = ''
as $$ select certification_level, count(*) from public.organizations group by 1 order by 1; $$;

revoke all on function public.staff_org_overview(text, int, text, boolean, int, int) from public, anon, authenticated;
revoke all on function public.staff_partner_clients() from public, anon, authenticated;
revoke all on function public.staff_levels() from public, anon, authenticated;
grant execute on function public.staff_org_overview(text, int, text, boolean, int, int) to service_role;
grant execute on function public.staff_partner_clients() to service_role;
grant execute on function public.staff_levels() to service_role;

-- -----------------------------------------------------------------------------
-- Robots de modération : une règle = une requête bornée (fenêtre de temps ou petit ensemble récent).
-- Créent un signalement, ou rafraîchissent le détail de celui déjà ouvert (jamais de doublon).
-- Renvoie le nombre de NOUVEAUX signalements.
-- -----------------------------------------------------------------------------
create or replace function public.moderation_bot(p_rule text)
returns integer
language plpgsql security definer set search_path = ''
as $$
declare v_created int := 0;
begin
  if p_rule = 'threat_reports.abuse' then
    -- (a) Plus de 20 identifiants signalés en 24 h, ou plus de la moitié de ses signalements contestés (90 j, au moins 4)
    with burst as (
      select organization_id, count(*) as n24
      from public.reputation_reports where created_at > now() - interval '24 hours'
      group by organization_id having count(*) > 20
    ), contested as (
      select r.organization_id, count(*) as total,
        count(*) filter (where exists (select 1 from public.reputation_disputes d where d.entry_id = r.entry_id and d.status <> 'pending_email')) as disputed
      from public.reputation_reports r where r.created_at > now() - interval '90 days'
      group by r.organization_id
      having count(*) >= 4
         and 2 * count(*) filter (where exists (select 1 from public.reputation_disputes d where d.entry_id = r.entry_id and d.status <> 'pending_email')) > count(*)
    ), ins as (
      insert into public.moderation_flags (organization_id, source, rule, severity, title, detail)
      select organization_id, 'bot', p_rule,
        case when coalesce(b.n24, 0) > 50 or (c.total is not null and b.n24 is not null) then 'high' else 'medium' end,
        'Signalements à la base de menaces en rafale ou très contestés',
        jsonb_build_object('reports_24h', coalesce(b.n24, 0), 'reports_90d', coalesce(c.total, 0), 'contested_90d', coalesce(c.disputed, 0))
      from burst b full join contested c using (organization_id)
      on conflict (rule, organization_id) where status = 'open'
        do update set detail = excluded.detail, severity = excluded.severity
      returning (xmax = 0) as inserted
    ) select count(*) filter (where inserted) into v_created from ins;

  elsif p_rule = 'org.new_aggressive' then
    -- (b) Entreprise de moins de 7 jours qui signale déjà des fraudes ou envoie beaucoup de demandes de vérification
    with fresh as (
      select o.id,
        (select count(*) from public.reputation_reports r where r.organization_id = o.id and r.verdict = 'fraud') as fraud,
        (select count(*) from public.verification_requests v where v.requester_org_id = o.id) as requests
      from public.organizations o where o.created_at > now() - interval '7 days'
    ), ins as (
      insert into public.moderation_flags (organization_id, source, rule, severity, title, detail)
      select id, 'bot', p_rule,
        case when fraud >= 3 or requests >= 10 then 'medium' else 'low' end,
        'Entreprise récente déjà très active (signalements, demandes de vérification)',
        jsonb_build_object('fraud_reports', fraud, 'verification_requests', requests)
      from fresh where fraud >= 1 or requests >= 5
      on conflict (rule, organization_id) where status = 'open'
        do update set detail = excluded.detail, severity = excluded.severity
      returning (xmax = 0) as inserted
    ) select count(*) filter (where inserted) into v_created from ins;

  elsif p_rule = 'org.impersonation' then
    -- (c) Nom très proche d'une entreprise certifiée, ou mots de banque / assurance sans être partenaire agréé.
    -- Bornée : entreprises créées depuis 90 jours (500 au plus) ; recherche par index trigramme.
    perform set_config('pg_trgm.similarity_threshold', '0.6', true);
    with recent as (
      select o.id, o.name, o.siren, o.kind, o.partner_status
      from public.organizations o where o.created_at > now() - interval '90 days'
      order by o.created_at desc limit 500
    ), candidates as (
      select r.id, sim.name as look_alike, sim.id as look_alike_id, sim.score,
        (r.kind = 'company' or r.partner_status <> 'approved')
          and r.name ~* '(banque|bank|cr[ée]dit|assurance|assureur|mutuelle|courtier|caisse d.?[ée]pargne|expert.?comptable|cabinet comptable)' as partner_words
      from recent r
      left join lateral (
        select c.id, c.name, extensions.similarity(lower(c.name), lower(r.name)) as score
        from public.organizations c
        where c.id <> r.id and c.certification_level >= 2
          and coalesce(c.siren, '-') <> coalesce(r.siren, '+')
          and lower(c.name) operator(extensions.%) lower(r.name)
        order by 3 desc limit 1
      ) sim on true
    ), ins as (
      insert into public.moderation_flags (organization_id, source, rule, severity, title, detail)
      select id, 'bot', p_rule,
        case when look_alike is not null then 'high' else 'medium' end,
        case when look_alike is not null then 'Nom très proche d''une entreprise certifiée' else 'Nom évoquant une banque ou un assureur, sans agrément' end,
        jsonb_build_object('look_alike_org_id', look_alike_id, 'look_alike_name', look_alike, 'similarity', round(coalesce(score, 0)::numeric, 2), 'partner_words', partner_words)
      from candidates where look_alike is not null or partner_words
      on conflict (rule, organization_id) where status = 'open'
        do update set detail = excluded.detail, severity = excluded.severity, title = excluded.title
      returning (xmax = 0) as inserted
    ) select count(*) filter (where inserted) into v_created from ins;

  elsif p_rule = 'api.canary' then
    -- (d1) Clé d'API piégée utilisée (24 h) : signalement global
    with hits as (
      select count(*) as n, count(distinct ip_hash) as networks, max(at) as last_at
      from public.security_events where kind = 'canary_key' and at > now() - interval '24 hours'
    ), ins as (
      insert into public.moderation_flags (organization_id, source, rule, severity, title, detail)
      select null, 'bot', p_rule, 'high', 'Clé d''API piégée utilisée',
        jsonb_build_object('hits_24h', n, 'networks', networks, 'last_at', last_at)
      from hits where n > 0
      on conflict (rule, organization_id) where status = 'open' do update set detail = excluded.detail
      returning (xmax = 0) as inserted
    ) select count(*) filter (where inserted) into v_created from ins;

  elsif p_rule = 'api.key_abuse' then
    -- (d2) Beaucoup d'événements de sécurité liés aux clés d'une entreprise (préfixe de clé, 24 h)
    with linked as (
      select k.organization_id, count(*) as n, count(distinct e.ip_hash) as networks
      from public.security_events e
      join public.api_keys k on k.prefix = e.detail ->> 'prefix'
      where e.at > now() - interval '24 hours' and e.kind <> 'canary_key' and e.detail ? 'prefix'
      group by k.organization_id having count(*) >= 10
    ), ins as (
      insert into public.moderation_flags (organization_id, source, rule, severity, title, detail)
      select organization_id, 'bot', p_rule, case when n >= 50 then 'high' else 'medium' end,
        'Nombreux événements de sécurité sur les clés d''API', jsonb_build_object('events_24h', n, 'networks', networks)
      from linked
      on conflict (rule, organization_id) where status = 'open' do update set detail = excluded.detail, severity = excluded.severity
      returning (xmax = 0) as inserted
    ) select count(*) filter (where inserted) into v_created from ins;

  elsif p_rule = 'threat.disputed_entries' then
    -- (e) Entrées de la base de menaces avec 3 contestations en attente ou plus (signalement global)
    with entries as (
      select d.entry_id, count(*) as pending
      from public.reputation_disputes d
      where d.status in ('open', 'in_review') and d.entry_id is not null
      group by d.entry_id having count(*) >= 3
      order by 2 desc limit 50
    ), agg as (
      select count(*) as n, jsonb_agg(jsonb_build_object('entry_id', e.entry_id, 'kind', r.kind, 'status', r.status, 'pending_disputes', e.pending)) as list
      from entries e join public.reputation_entries r on r.id = e.entry_id
    ), ins as (
      insert into public.moderation_flags (organization_id, source, rule, severity, title, detail)
      select null, 'bot', p_rule, 'medium', 'Entrées de la base de menaces très contestées', jsonb_build_object('entries', n, 'list', list)
      from agg where n > 0
      on conflict (rule, organization_id) where status = 'open' do update set detail = excluded.detail
      returning (xmax = 0) as inserted
    ) select count(*) filter (where inserted) into v_created from ins;

  elsif p_rule = 'integration.failing' then
    -- (f) Connecteurs en erreur depuis plus d'une heure (dernière synchronisation ancienne ou absente)
    with failing as (
      select organization_id, count(*) as n, jsonb_agg(provider order by provider) as providers
      from public.integrations
      where status = 'error' and last_error is not null
        and coalesce(last_sync_at, created_at) < now() - interval '1 hour'
      group by organization_id
    ), ins as (
      insert into public.moderation_flags (organization_id, source, rule, severity, title, detail)
      select organization_id, 'bot', p_rule, case when n >= 2 then 'medium' else 'low' end,
        'Connecteurs en échec répété', jsonb_build_object('failing', n, 'providers', providers)
      from failing
      on conflict (rule, organization_id) where status = 'open' do update set detail = excluded.detail, severity = excluded.severity
      returning (xmax = 0) as inserted
    ) select count(*) filter (where inserted) into v_created from ins;

  elsif p_rule = 'partner.attest_burst' then
    -- (g) Partenaire qui atteste beaucoup de clients en très peu de temps (10 en 1 h ou 30 en 24 h)
    with bursts as (
      select partner_org_id,
        count(*) filter (where created_at > now() - interval '1 hour') as n1h,
        count(*) as n24h
      from public.partner_portfolios
      where created_at > now() - interval '24 hours' and (attest_identity or attest_iban is not null)
      group by partner_org_id
      having count(*) filter (where created_at > now() - interval '1 hour') >= 10 or count(*) >= 30
    ), ins as (
      insert into public.moderation_flags (organization_id, source, rule, severity, title, detail)
      select partner_org_id, 'bot', p_rule, 'high', 'Attestations de clients en rafale',
        jsonb_build_object('attestations_1h', n1h, 'attestations_24h', n24h)
      from bursts
      on conflict (rule, organization_id) where status = 'open' do update set detail = excluded.detail
      returning (xmax = 0) as inserted
    ) select count(*) filter (where inserted) into v_created from ins;

  else
    raise exception 'règle inconnue : %', p_rule;
  end if;
  return v_created;
end;
$$;
revoke all on function public.moderation_bot(text) from public, anon, authenticated;
grant execute on function public.moderation_bot(text) to service_role;

-- -----------------------------------------------------------------------------
-- Purge : bugs 12 mois, journal de l'équipe 3 ans, signalements traités 2 ans
-- -----------------------------------------------------------------------------
create or replace function private.purge_staff()
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  delete from public.bug_reports where created_at < now() - interval '12 months';
  perform set_config('sentinelle.staff_purge', 'on', true);
  delete from public.staff_audit where at < now() - interval '3 years';
  perform set_config('sentinelle.staff_purge', 'off', true);
  delete from public.moderation_flags where status <> 'open' and coalesce(resolved_at, created_at) < now() - interval '2 years';
  update public.staff_pending_actions set status = 'expired' where status = 'pending' and expires_at < now();
  delete from public.staff_pending_actions where requested_at < now() - interval '3 years';
  delete from public.announcements where ends_at < now() - interval '12 months';
end;
$$;
revoke all on function private.purge_staff() from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- Santé du système et vues transverses (serveur seulement)
-- -----------------------------------------------------------------------------
-- Événements de sécurité par heure sur 24 h
create or replace function public.staff_security_hourly()
returns table (hour timestamptz, kind text, n bigint)
language sql stable security definer set search_path = ''
as $$
  select date_trunc('hour', at), kind, count(*)
  from public.security_events where at > now() - interval '24 hours'
  group by 1, 2 order by 1;
$$;

-- Dernières exécutions des tâches planifiées pg_cron (vide si pg_cron n'est pas là)
create or replace function public.staff_cron_runs()
returns table (jobname text, status text, start_time timestamptz, end_time timestamptz, message text)
language plpgsql stable security definer set search_path = ''
as $$
begin
  return query
    select j.jobname::text, d.status::text, d.start_time, d.end_time, left(d.return_message, 200)::text
    from cron.job_run_details d join cron.job j on j.jobid = d.jobid
    order by d.start_time desc limit 20;
exception when others then
  return;
end;
$$;

-- Alertes de toutes les entreprises : compteurs seulement
create or replace function public.staff_alert_stats()
returns table (level text, status text, n bigint)
language sql stable security definer set search_path = ''
as $$ select level, status, count(*) from public.alerts group by 1, 2; $$;

revoke all on function public.staff_security_hourly() from public, anon, authenticated;
revoke all on function public.staff_cron_runs() from public, anon, authenticated;
revoke all on function public.staff_alert_stats() from public, anon, authenticated;
grant execute on function public.staff_security_hourly() to service_role;
grant execute on function public.staff_cron_runs() to service_role;
grant execute on function public.staff_alert_stats() to service_role;

do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.unschedule(jobid) from cron.job where jobname = 'sentinelle-purge-staff';
    perform cron.schedule('sentinelle-purge-staff', '0 4 * * *', 'select private.purge_staff()');
  end if;
exception when others then
  raise notice 'pg_cron indisponible (%), purge à planifier : select private.purge_staff()', sqlerrm;
end $$;
