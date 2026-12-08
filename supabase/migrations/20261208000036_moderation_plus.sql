-- =============================================================================
-- MODÉRATION AVANCÉE (console d'équipe > Modération)
--  * community_reports    : signalements d'une fiche par la communauté (fiche publique /v/<slug>, fiche partenaire
--                           de la console). Chaque signalement alimente un moderation_flags (source 'user').
--                           Jamais d'adresse IP : reporter_hash = HMAC de l'IP (clé serveur, jamais en base).
--                           L'auteur d'un signalement n'est jamais montré à l'entreprise signalée.
--  * moderation_templates : modèles de décisions (notes de traitement, réponses aux appels) et de motifs (sanctions).
--  * sanction_appeals     : appels d'une sanction par l'entreprise. Un seul appel en attente par entreprise.
--                           Celui qui a posé la sanction ne tranche jamais l'appel (serveur + déclencheur).
--  * escalation_rules     : seuils d'escalade automatiques (ex. 3 signalements graves en 24 h → administrateurs).
--  * escalation_firings   : déclenchements déjà faits (idempotence : une fois par règle, entreprise et fenêtre).
-- RLS activée partout, aucun droit direct pour anon / authenticated : tout passe par le serveur (service_role)
-- après contrôle des droits (console : requireStaff / runStaffAction ; clients : session + rôle).
-- =============================================================================

create table if not exists public.community_reports (
  id                uuid primary key default gen_random_uuid(),
  target_type       text not null check (target_type in ('organization', 'public_page')),
  target_id         uuid not null references public.organizations (id) on delete cascade,
  reason            text not null check (reason in ('usurpation', 'fausses_informations', 'fraude', 'contenu_inapproprie', 'autre')),
  severity          text not null check (severity in ('low', 'medium', 'high')),
  details           text check (details is null or char_length(details) <= 2000),
  reporter_org_id   uuid references public.organizations (id) on delete set null,
  reporter_user_id  uuid references auth.users (id) on delete set null,
  reporter_hash     text check (reporter_hash is null or reporter_hash ~ '^[0-9a-f]{64}$'),
  status            text not null default 'new' check (status in ('new', 'reviewed', 'dismissed')),
  flag_id           uuid references public.moderation_flags (id) on delete set null,
  created_at        timestamptz not null default now(),
  -- On ne se signale pas soi-même
  check (reporter_org_id is null or reporter_org_id <> target_id)
);
create index if not exists community_reports_target on public.community_reports (target_id, created_at desc);
create index if not exists community_reports_flag on public.community_reports (flag_id) where flag_id is not null;
create index if not exists community_reports_status on public.community_reports (status, created_at desc);
create index if not exists community_reports_reporter on public.community_reports (reporter_hash, target_id, created_at desc) where reporter_hash is not null;
create index if not exists community_reports_severity_recent on public.community_reports (severity, created_at desc);

create table if not exists public.moderation_templates (
  id             uuid primary key default gen_random_uuid(),
  kind           text not null check (kind in ('decision', 'motif')),
  title          text not null check (char_length(title) between 3 and 120),
  body           text not null check (char_length(body) between 3 and 2000),
  sanction_kind  text check (sanction_kind is null or sanction_kind in ('warning', 'network_restricted', 'suspended', 'banned')),
  created_by     uuid references auth.users (id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  -- Le type de sanction suggéré n'a de sens que pour un motif
  check (kind = 'motif' or sanction_kind is null)
);
create index if not exists moderation_templates_kind on public.moderation_templates (kind, title);

create table if not exists public.sanction_appeals (
  id                 uuid primary key default gen_random_uuid(),
  sanction_id        uuid not null references public.org_sanctions (id) on delete cascade,
  organization_id    uuid not null references public.organizations (id) on delete cascade,
  requester_user_id  uuid references auth.users (id) on delete set null,
  message            text not null check (char_length(message) between 10 and 4000),
  status             text not null default 'pending' check (status in ('pending', 'upheld', 'overturned', 'partially')),
  decided_by         uuid references auth.users (id) on delete set null,
  decision_note      text check (decision_note is null or char_length(decision_note) <= 2000),
  decided_at         timestamptz,
  created_at         timestamptz not null default now(),
  check ((status = 'pending') = (decided_at is null))
);
-- Une seule demande en attente à la fois par entreprise
create unique index if not exists sanction_appeals_one_pending on public.sanction_appeals (organization_id) where status = 'pending';
create index if not exists sanction_appeals_status on public.sanction_appeals (status, created_at desc);
create index if not exists sanction_appeals_sanction on public.sanction_appeals (sanction_id);

-- Défense en profondeur : l'auteur de la sanction ne peut pas trancher son appel (aussi vérifié par le serveur)
create or replace function private.sanction_appeal_decider_check()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  author uuid;
begin
  if new.decided_by is not null and new.status <> 'pending' then
    select s.created_by into author from public.org_sanctions s where s.id = new.sanction_id;
    if author is not null and author = new.decided_by then
      raise exception 'L''auteur de la sanction ne peut pas trancher son appel' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function private.sanction_appeal_decider_check() from public, anon, authenticated;
drop trigger if exists sanction_appeals_decider on public.sanction_appeals;
create trigger sanction_appeals_decider
  before insert or update on public.sanction_appeals
  for each row execute function private.sanction_appeal_decider_check();

create table if not exists public.escalation_rules (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique check (char_length(name) between 3 and 120),
  -- {"severity": "high"|"medium"|"low", "count": 1..1000, "window_hours": 1..720} (validé par le serveur, Zod)
  condition   jsonb not null check (
    jsonb_typeof(condition) = 'object'
    and condition->>'severity' in ('low', 'medium', 'high')
    and (condition->>'count') ~ '^[0-9]+$' and (condition->>'count')::int between 1 and 1000
    and (condition->>'window_hours') ~ '^[0-9]+$' and (condition->>'window_hours')::int between 1 and 720
  ),
  action      text not null check (action in ('notify_admins', 'raise_priority')),
  enabled     boolean not null default true,
  updated_by  uuid references auth.users (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

insert into public.escalation_rules (name, condition, action, enabled)
values ('3 signalements graves en 24 h', '{"severity": "high", "count": 3, "window_hours": 24}'::jsonb, 'notify_admins', true)
on conflict (name) do nothing;

create table if not exists public.escalation_firings (
  id               bigint generated always as identity primary key,
  rule_id          uuid not null references public.escalation_rules (id) on delete cascade,
  organization_id  uuid not null references public.organizations (id) on delete cascade,
  window_start     timestamptz not null,
  report_count     integer not null,
  fired_at         timestamptz not null default now(),
  unique (rule_id, organization_id, window_start)
);
create index if not exists escalation_firings_recent on public.escalation_firings (rule_id, organization_id, fired_at desc);

alter table public.community_reports     enable row level security;
alter table public.moderation_templates  enable row level security;
alter table public.sanction_appeals      enable row level security;
alter table public.escalation_rules      enable row level security;
alter table public.escalation_firings    enable row level security;
revoke all on public.community_reports, public.moderation_templates, public.sanction_appeals, public.escalation_rules, public.escalation_firings
  from anon, authenticated;

-- -----------------------------------------------------------------------------
-- Escalade : entreprises ayant reçu au moins p_count signalements de la communauté de gravité ≥ p_severity
-- pendant les p_window_hours dernières heures (requête bornée par l'index (severity, created_at)).
-- -----------------------------------------------------------------------------
create or replace function public.moderation_escalation_candidates(p_severity text, p_count integer, p_window_hours integer)
returns table (organization_id uuid, report_count integer)
language sql stable security definer set search_path = ''
as $$
  select r.target_id, count(*)::int
  from public.community_reports r
  where r.created_at > now() - make_interval(hours => greatest(1, least(p_window_hours, 720)))
    and r.status <> 'dismissed'
    and case r.severity when 'high' then 3 when 'medium' then 2 else 1 end
        >= case p_severity when 'high' then 3 when 'medium' then 2 else 1 end
  group by r.target_id
  having count(*) >= greatest(1, p_count)
  limit 500;
$$;
revoke all on function public.moderation_escalation_candidates(text, integer, integer) from public, anon, authenticated;
grant execute on function public.moderation_escalation_candidates(text, integer, integer) to service_role;

-- -----------------------------------------------------------------------------
-- Purge : signalements de la communauté traités 2 ans, appels tranchés 3 ans, déclenchements 1 an
-- -----------------------------------------------------------------------------
create or replace function private.purge_moderation_plus()
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  delete from public.community_reports where status <> 'new' and created_at < now() - interval '2 years';
  delete from public.sanction_appeals where status <> 'pending' and decided_at < now() - interval '3 years';
  delete from public.escalation_firings where fired_at < now() - interval '1 year';
end;
$$;
revoke all on function private.purge_moderation_plus() from public, anon, authenticated;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'sentinelle-purge-moderation-plus';
    perform cron.schedule('sentinelle-purge-moderation-plus', '40 4 * * *', 'select private.purge_moderation_plus()');
  end if;
exception when others then
  raise notice 'pg_cron indisponible (%), purge à planifier : select private.purge_moderation_plus()', sqlerrm;
end $$;

comment on table public.community_reports is 'Signalements de fiches par la communauté. Écrits par le serveur ; l''auteur n''est jamais montré à l''entreprise signalée. Aucune IP : HMAC seulement.';
comment on table public.moderation_templates is 'Modèles de décisions et de motifs de la console d''équipe.';
comment on table public.sanction_appeals is 'Appels des sanctions. Un seul en attente par entreprise ; l''auteur de la sanction ne tranche jamais.';
comment on table public.escalation_rules is 'Seuils d''escalade automatiques de la modération (appliqués par /api/cron/moderation et à chaque signalement).';
comment on table public.escalation_firings is 'Déclenchements d''escalade déjà faits (une fois par règle, entreprise et fenêtre).';
