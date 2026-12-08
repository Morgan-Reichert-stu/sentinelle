-- =============================================================================
-- COMMUNAUTÉ (console d'équipe > Communauté) : consultations, notes de version, état du service.
--  * surveys / survey_responses : sondages lancés auprès des entreprises et des partenaires.
--    Une seule réponse par personne et par consultation, imposée même en anonyme par une empreinte
--    HMAC (calculée par le serveur, clé jamais en base) dans la colonne unique respondent_hash.
--  * release_notes : notes de version (page publique /nouveautes, publiées seulement).
--  * incidents / incident_updates : page publique /statut.
-- RLS activée partout, aucun droit direct pour anon / authenticated : lecture et écriture par le serveur
-- (service_role) après contrôle des droits. Lecture publique uniquement par des fonctions security definer
-- qui ne renvoient que les colonnes publiques (jamais created_by).
-- =============================================================================

create table if not exists public.surveys (
  id           uuid primary key default gen_random_uuid(),
  title        text not null check (char_length(title) between 3 and 140),
  description  text check (char_length(description) <= 2000),
  audience     text not null default 'all' check (audience in ('all', 'companies', 'partners')),
  status       text not null default 'draft' check (status in ('draft', 'open', 'closed')),
  anonymous    boolean not null default true,
  opens_at     timestamptz,
  closes_at    timestamptz,
  -- [{id, type: 'choice'|'multi'|'rating'|'text', label, options?, required}] (validé par le serveur, Zod)
  questions    jsonb not null default '[]'::jsonb check (jsonb_typeof(questions) = 'array' and jsonb_array_length(questions) <= 30),
  created_by   uuid references auth.users (id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint surveys_dates check (closes_at is null or opens_at is null or closes_at > opens_at)
);
create index if not exists surveys_status on public.surveys (status, created_at desc);

create table if not exists public.survey_responses (
  id               uuid primary key default gen_random_uuid(),
  survey_id        uuid not null references public.surveys (id) on delete cascade,
  organization_id  uuid references public.organizations (id) on delete set null, -- null si anonyme
  user_id          uuid references auth.users (id) on delete set null,           -- null si anonyme
  -- HMAC(clé serveur, survey_id:user_id) : empêche une deuxième réponse sans révéler qui a répondu
  respondent_hash  text not null unique check (respondent_hash ~ '^[0-9a-f]{64}$'),
  answers          jsonb not null check (jsonb_typeof(answers) = 'object'),
  created_at       timestamptz not null default now()
);
create index if not exists survey_responses_survey on public.survey_responses (survey_id, created_at desc);

create table if not exists public.release_notes (
  id            uuid primary key default gen_random_uuid(),
  title         text not null check (char_length(title) between 3 and 140),
  body          text not null default '' check (char_length(body) <= 8000), -- markdown simple
  category      text not null default 'nouveau' check (category in ('nouveau', 'amelioration', 'correction', 'securite')),
  audience      text not null default 'all' check (audience in ('all', 'companies', 'partners')),
  published_at  timestamptz, -- null = brouillon
  created_by    uuid references auth.users (id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists release_notes_published on public.release_notes (published_at desc nulls first);

create table if not exists public.incidents (
  id               uuid primary key default gen_random_uuid(),
  title            text not null check (char_length(title) between 3 and 140),
  status           text not null default 'investigating' check (status in ('investigating', 'identified', 'monitoring', 'resolved')),
  impact           text not null default 'minor' check (impact in ('minor', 'major', 'critical')),
  components       text[] not null default '{}' check (components <@ array['console', 'api', 'connexion', 'mails', 'badge', 'site']::text[]),
  started_at       timestamptz not null default now(),
  resolved_at      timestamptz,
  postmortem       text check (char_length(postmortem) <= 8000),
  -- Bandeau « Incident » créé automatiquement à l'ouverture, retiré à la résolution
  announcement_id  uuid references public.announcements (id) on delete set null,
  created_by       uuid references auth.users (id) on delete set null,
  created_at       timestamptz not null default now(),
  constraint incidents_resolved check ((status = 'resolved') = (resolved_at is not null))
);
create index if not exists incidents_started on public.incidents (started_at desc);

create table if not exists public.incident_updates (
  id           uuid primary key default gen_random_uuid(),
  incident_id  uuid not null references public.incidents (id) on delete cascade,
  status       text not null check (status in ('investigating', 'identified', 'monitoring', 'resolved')),
  body         text not null check (char_length(body) between 3 and 4000),
  created_by   uuid references auth.users (id) on delete set null,
  created_at   timestamptz not null default now()
);
create index if not exists incident_updates_incident on public.incident_updates (incident_id, created_at desc);

alter table public.surveys           enable row level security;
alter table public.survey_responses  enable row level security;
alter table public.release_notes     enable row level security;
alter table public.incidents         enable row level security;
alter table public.incident_updates  enable row level security;
revoke all on public.surveys, public.survey_responses, public.release_notes, public.incidents, public.incident_updates
  from anon, authenticated;

comment on table public.survey_responses is 'Réponses aux consultations. Anonyme : ni organisation ni utilisateur, date arrondie au jour. Une réponse par personne (respondent_hash).';

-- -----------------------------------------------------------------------------
-- Lecture publique (site) : colonnes publiques seulement
-- -----------------------------------------------------------------------------
create or replace function public.public_release_notes(p_limit int default 50)
returns table (id uuid, title text, body text, category text, audience text, published_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select r.id, r.title, r.body, r.category, r.audience, r.published_at
  from public.release_notes r
  where r.published_at is not null and r.published_at <= now()
  order by r.published_at desc
  limit greatest(1, least(p_limit, 200));
$$;

-- Incidents en cours + incidents des p_days derniers jours (90 par défaut)
create or replace function public.public_incidents(p_days int default 90)
returns table (id uuid, title text, status text, impact text, components text[], started_at timestamptz, resolved_at timestamptz, postmortem text)
language sql
stable
security definer
set search_path = ''
as $$
  select i.id, i.title, i.status, i.impact, i.components, i.started_at, i.resolved_at, i.postmortem
  from public.incidents i
  where i.resolved_at is null or i.started_at >= now() - make_interval(days => greatest(1, least(p_days, 366)))
  order by i.started_at desc
  limit 200;
$$;

create or replace function public.public_incident_updates(p_days int default 90)
returns table (incident_id uuid, status text, body text, created_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select u.incident_id, u.status, u.body, u.created_at
  from public.incident_updates u
  join public.incidents i on i.id = u.incident_id
  where i.resolved_at is null or i.started_at >= now() - make_interval(days => greatest(1, least(p_days, 366)))
  order by u.created_at desc
  limit 1000;
$$;

revoke execute on function public.public_release_notes(int), public.public_incidents(int), public.public_incident_updates(int) from public;
grant execute on function public.public_release_notes(int), public.public_incidents(int), public.public_incident_updates(int) to anon, authenticated, service_role;

-- -----------------------------------------------------------------------------
-- Console d'équipe : comptages (serveur seulement)
-- -----------------------------------------------------------------------------
-- Nombre de réponses par consultation
create or replace function public.staff_survey_counts()
returns table (survey_id uuid, n bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select r.survey_id, count(*)::bigint from public.survey_responses r group by r.survey_id;
$$;

-- Personnes visées (comptes actifs des entreprises / des partenaires), pour le taux de réponse
create or replace function public.staff_survey_audience_sizes()
returns table (audience text, n bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select case when o.kind = 'company' then 'companies' else 'partners' end, count(distinct m.user_id)::bigint
  from public.organization_members m
  join public.organizations o on o.id = m.organization_id
  where m.is_active and m.user_id is not null
  group by 1;
$$;

revoke execute on function public.staff_survey_counts(), public.staff_survey_audience_sizes() from public, anon, authenticated;
grant execute on function public.staff_survey_counts(), public.staff_survey_audience_sizes() to service_role;
