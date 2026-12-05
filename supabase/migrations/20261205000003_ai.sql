-- =============================================================================
-- 0003 — COUCHE IA : règles, réputation partagée, profils comportementaux,
--        enquêtes (et leurs étapes affichées en direct), alertes, retours.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- RÈGLES : séparées du code, déclaratives, propres à chaque entreprise.
-- Ce sont elles qui produisent le score (l'IA ne peut pas le faire baisser).
-- -----------------------------------------------------------------------------
create table public.rules (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations (id) on delete cascade, -- null = règle par défaut (globale)
  code            text not null,                 -- ex. 'payment.amount_above_threshold'
  name            text not null,
  description     text,
  event_types     text[] not null default '{}',  -- événements concernés
  params          jsonb not null default '{}',   -- ex. { "threshold": 10000 }
  dimension       text not null check (dimension in ('novelty', 'pressure', 'stakes', 'reputation')),
  weight          int not null default 10 check (weight between 0 and 100),
  is_enabled      boolean not null default true,
  created_at      timestamptz not null default now(),
  unique (organization_id, code)
);

-- -----------------------------------------------------------------------------
-- RÉPUTATION PARTAGÉE (intelligence collective entre entreprises).
-- RGPD : on ne stocke JAMAIS la valeur en clair, seulement son empreinte SHA-256
-- après normalisation. Aucune organisation n'est visible des autres.
-- -----------------------------------------------------------------------------
create table public.reputation_entries (
  id            uuid primary key default gen_random_uuid(),
  kind          text not null check (kind in ('email', 'domain', 'phone', 'iban')),
  value_hash    text not null,
  status        text not null default 'suspect' check (status in ('blacklisted', 'suspect', 'greenlisted')),
  fraud_reports int not null default 0,
  legit_reports int not null default 0,
  source        text not null default 'community' check (source in ('community', 'seed', 'threat_feed')),
  first_seen    timestamptz not null default now(),
  last_seen     timestamptz not null default now(),
  unique (kind, value_hash)
);

create table public.reputation_reports (
  id              uuid primary key default gen_random_uuid(),
  entry_id        uuid not null references public.reputation_entries (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  verdict         text not null check (verdict in ('fraud', 'legit')),
  created_at      timestamptz not null default now(),
  unique (entry_id, organization_id)   -- une entreprise = une voix (anti-empoisonnement)
);

create or replace function public.normalize_identifier(kind text, raw text)
returns text
language sql immutable
as $$
  select case kind
    when 'email'  then lower(trim(raw))
    when 'domain' then regexp_replace(lower(trim(raw)), '^www\.', '')
    when 'phone'  then regexp_replace(regexp_replace(raw, '[^0-9+]', '', 'g'), '^0', '+33')
    when 'iban'   then upper(regexp_replace(raw, '\s', '', 'g'))
  end;
$$;

create or replace function public.identifier_hash(kind text, raw text)
returns text
language sql immutable
as $$
  select encode(extensions.digest(public.normalize_identifier(kind, raw), 'sha256'), 'hex');
$$;

-- Signalement par une entreprise. Statut recalculé :
--  >= 2 entreprises distinctes "fraude" (et plus de fraude que légitime) => blacklisted
--  >= 3 "légitime" et aucune fraude => greenlisted
create or replace function public.report_identifier(org uuid, kind text, raw text, verdict text)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  e public.reputation_entries;
begin
  if not public.is_org_member(org) then
    raise exception 'Accès refusé';
  end if;

  insert into public.reputation_entries (kind, value_hash)
  values (kind, public.identifier_hash(kind, raw))
  on conflict (kind, value_hash) do update set last_seen = now()
  returning * into e;

  insert into public.reputation_reports (entry_id, organization_id, verdict)
  values (e.id, org, verdict)
  on conflict (entry_id, organization_id) do update set verdict = excluded.verdict, created_at = now();

  update public.reputation_entries r set
    fraud_reports = (select count(*) from public.reputation_reports where entry_id = e.id and verdict = 'fraud'),
    legit_reports = (select count(*) from public.reputation_reports where entry_id = e.id and verdict = 'legit')
  where r.id = e.id;

  update public.reputation_entries r set status = case
      when r.source in ('seed', 'threat_feed') and r.status = 'blacklisted' then 'blacklisted'
      when r.fraud_reports >= 2 and r.fraud_reports > r.legit_reports then 'blacklisted'
      when r.legit_reports >= 3 and r.fraud_reports = 0 then 'greenlisted'
      else 'suspect'
    end
  where r.id = e.id;
end;
$$;
revoke all on function public.report_identifier(uuid, text, text, text) from public, anon;
grant execute on function public.report_identifier(uuid, text, text, text) to authenticated;

-- Consultation : renvoie le statut d'un identifiant sans jamais exposer qui l'a signalé
create or replace function public.lookup_identifier(kind text, raw text)
returns table (status text, fraud_reports int, legit_reports int, source text)
language sql stable security definer set search_path = public
as $$
  select r.status, r.fraud_reports, r.legit_reports, r.source
  from public.reputation_entries r
  where r.kind = lookup_identifier.kind and r.value_hash = public.identifier_hash(lookup_identifier.kind, raw);
$$;
revoke all on function public.lookup_identifier(text, text) from public, anon;
grant execute on function public.lookup_identifier(text, text) to authenticated, service_role;

-- -----------------------------------------------------------------------------
-- PROFILS COMPORTEMENTAUX (appris) : habitudes par tiers et par entreprise
-- -----------------------------------------------------------------------------
create table public.behavior_profiles (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  subject_type    text not null check (subject_type in ('counterparty', 'member', 'organization')),
  subject_id      uuid not null,
  stats           jsonb not null default '{}',   -- montants moyens, écart-type, jours/heures habituels, pays…
  sample_size     int not null default 0,
  updated_at      timestamptz not null default now(),
  unique (organization_id, subject_type, subject_id)
);

-- -----------------------------------------------------------------------------
-- ENQUÊTES : une par événement analysé. Les étapes sont diffusées en temps réel.
-- -----------------------------------------------------------------------------
create table public.investigations (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  event_id        uuid references public.events (id) on delete set null,
  entity_type     text not null,
  entity_id       uuid,
  status          text not null default 'running' check (status in ('running', 'completed', 'failed')),
  risk_score      int check (risk_score between 0 and 100),
  risk_level      text check (risk_level in ('none', 'low', 'medium', 'high', 'critical')),
  novelty         int check (novelty between 0 and 100),
  pressure        int check (pressure between 0 and 100),
  stakes          int check (stakes between 0 and 100),
  summary         text,             -- explication en langage clair
  recommendation  text,             -- action recommandée
  ai_model        text,
  started_at      timestamptz not null default now(),
  completed_at    timestamptz
);
create index on public.investigations (organization_id, started_at desc);
create index on public.investigations (entity_type, entity_id);

create table public.investigation_steps (
  id               bigint generated always as identity primary key,
  investigation_id uuid not null references public.investigations (id) on delete cascade,
  organization_id  uuid not null references public.organizations (id) on delete cascade,
  agent            text not null,     -- 'investigator', 'sentinel', …
  tool             text,              -- 'check_domain', 'check_iban', …
  label            text not null,     -- texte affiché : "Domaine créé il y a 4 jours"
  outcome          text not null check (outcome in ('pass', 'info', 'warn', 'fail')),
  dimension        text check (dimension in ('novelty', 'pressure', 'stakes', 'reputation')),
  weight           int not null default 0,
  detail           jsonb not null default '{}',
  created_at       timestamptz not null default now()
);
create index on public.investigation_steps (investigation_id, id);

-- -----------------------------------------------------------------------------
-- ALERTES & RETOURS UTILISATEURS
-- -----------------------------------------------------------------------------
create table public.alerts (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid not null references public.organizations (id) on delete cascade,
  investigation_id uuid not null references public.investigations (id) on delete cascade,
  entity_type      text not null,
  entity_id        uuid,
  level            text not null check (level in ('low', 'medium', 'high', 'critical')),
  title            text not null,
  status           text not null default 'open' check (status in ('open', 'legit', 'fraud', 'dismissed')),
  callback_contact_id uuid references public.contacts (id) on delete set null, -- qui rappeler (numéro de confiance)
  resolved_by      uuid references public.organization_members (id) on delete set null,
  resolved_at      timestamptz,
  resolution_note  text,
  created_at       timestamptz not null default now()
);
create index on public.alerts (organization_id, status, created_at desc);
create index on public.alerts (entity_type, entity_id);

-- -----------------------------------------------------------------------------
-- RLS
-- -----------------------------------------------------------------------------
alter table public.rules               enable row level security;
alter table public.reputation_entries  enable row level security;
alter table public.reputation_reports  enable row level security;
alter table public.behavior_profiles   enable row level security;
alter table public.investigations      enable row level security;
alter table public.investigation_steps enable row level security;
alter table public.alerts              enable row level security;

create policy "règles: lecture" on public.rules
  for select using (organization_id is null or public.is_org_member(organization_id));
create policy "règles: gestion admin" on public.rules
  for all using (public.has_org_role(organization_id, array['owner','admin']::public.member_role[]))
  with check (public.has_org_role(organization_id, array['owner','admin']::public.member_role[]));

-- Réputation : accès uniquement via lookup_identifier()/report_identifier()
-- (aucune policy = aucune lecture directe depuis le client).
create policy "rapports: les siens" on public.reputation_reports
  for select using (public.is_org_member(organization_id));

create policy "profils: lecture" on public.behavior_profiles
  for select using (public.is_org_member(organization_id));

create policy "enquêtes: lecture" on public.investigations
  for select using (public.is_org_member(organization_id));
create policy "étapes: lecture" on public.investigation_steps
  for select using (public.is_org_member(organization_id));

create policy "alertes: lecture" on public.alerts
  for select using (public.is_org_member(organization_id));
create policy "alertes: résolution" on public.alerts
  for update using (public.has_org_role(organization_id, array['owner','admin','manager','accountant','employee']::public.member_role[]));

-- L'écriture des enquêtes/étapes/alertes/profils se fait côté serveur par
-- l'orchestrateur (clé service_role), jamais depuis le navigateur.

-- -----------------------------------------------------------------------------
-- Temps réel : le panneau d'enquête et les alertes s'actualisent en direct
-- -----------------------------------------------------------------------------
alter publication supabase_realtime add table public.investigation_steps;
alter publication supabase_realtime add table public.investigations;
alter publication supabase_realtime add table public.alerts;
