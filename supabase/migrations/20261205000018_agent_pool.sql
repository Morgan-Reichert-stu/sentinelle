-- =============================================================================
-- 0018 — POOL D'AGENTS : bibliothèque d'attaques (signaux, contrôles), agents et
--        outils autorisés, file de travail, trace d'exécution, propositions
--        soumises à validation humaine, mémoire, connaissances, évaluation.
--
-- Principe : les agents conseillent, les règles décident, les personnes valident.
--   - Aucun outil d'agent n'écrit payments, bank_accounts, counterparties, contacts
--     ni le statut d'une alerte. Seule voie : une ligne agent_proposals, validée par
--     une personne via le flux existant action_approvals.
--   - La trace visible reste events → investigations → investigation_steps → alerts ;
--     agent_run_id dit seulement quelle exécution a écrit une étape.
--   - Le contenu entrant est hostile (ATK-14) : content_trust, injection_suspected,
--     arguments d'outils = identifiants, jamais le contenu.
--   - Échec = fermé : une tâche qui épuise ses essais devient « dead », y compris
--     quand le worker meurt pendant le dernier essai.
--   - Additif uniquement : rien d'existant n'est supprimé ni réécrit.
-- Les workers se connectent avec la clé service_role ; les utilisateurs n'écrivent
-- jamais dans les tables agent_*.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Bibliothèque d'attaques partagée (sans organization_id, comme reputation_entries).
--    Aucune donnée client.
-- -----------------------------------------------------------------------------
create table public.attack_types (
  id               text primary key,                       -- ATK-01 …
  name_en          text not null,
  name_fr          text not null,
  family           text not null,                          -- Payment fraud, Impersonation, …
  channels         text[] not null default '{}',
  target_roles     text[] not null default '{}',
  typical_pretext  text not null,                          -- « comment ça marche »
  warning_signs    text,                                   -- texte simple, pour les personnes et les prompts
  main_defence     text,
  severity         text not null check (severity in ('high', 'medium', 'low')),
  product_coverage text not null check (product_coverage in ('yes', 'partly', 'no')),
  ai_amplified     boolean not null default false,
  sector_notes     jsonb not null default '{}',
  version          int not null default 1,
  reviewed_on      date
);

-- Un signal qu'un agent ou une règle peut lever (IND-01 …).
-- Les codes des règles existantes (src/ai/rules/defaults.ts, ex. 'email.reply_to_mismatch')
-- ne sont pas renommés : la correspondance signal ⇄ règle est décidée à part.
-- dimension : valeurs des colonnes de investigations (novelty, pressure, stakes) ; null = non décidé.
create table public.signal_catalog (
  code         text primary key,
  description  text not null,
  detected_by  text not null,                             -- rule, email_agent, verification_agent, human, …
  dimension    text check (dimension in ('novelty', 'pressure', 'stakes')),
  data_needed  text
);

-- Une vérification que le produit fait ou fait faire à une personne (CHK-01 …).
create table public.control_catalog (
  code         text primary key,
  description  text not null,
  performed_by text not null,                             -- rule, agent, human, network
  type         text not null                              -- signal / blocking / evidence …
);

create table public.attack_signals (
  attack_id   text references public.attack_types (id) on delete cascade,
  signal_code text references public.signal_catalog (code) on delete cascade,
  primary key (attack_id, signal_code)
);

create table public.attack_controls (
  attack_id    text references public.attack_types (id) on delete cascade,
  control_code text references public.control_catalog (code) on delete cascade,
  primary key (attack_id, control_code)
);

-- Rattache la chaîne d'analyse existante à la bibliothèque.
alter table public.investigations add column if not exists attack_type_id text references public.attack_types (id);
alter table public.alerts         add column if not exists attack_type_id text references public.attack_types (id);

-- -----------------------------------------------------------------------------
-- 2. Définition des agents (partagée)
-- -----------------------------------------------------------------------------
create table public.agents (
  code        text primary key,                            -- triage, email_analyst, …
  name        text not null,
  role        text not null,                               -- une phrase : à quoi il sert
  model       text not null,                               -- identifiant du modèle utilisé par le worker
  handles     text[] not null default '{}',                -- types d'événements acceptés (mail.received, …)
  can_propose boolean not null default false,              -- peut créer des agent_proposals
  is_enabled  boolean not null default true,
  created_at  timestamptz not null default now()
);

-- Versions des prompts : chaque exécution renvoie au texte exact utilisé.
create table public.agent_prompts (
  agent_code text references public.agents (code) on delete cascade,
  version    int  not null,
  body       text not null,
  body_hash  text not null,
  is_current boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (agent_code, version)
);
create unique index agent_prompts_one_current on public.agent_prompts (agent_code) where is_current;

-- Capacités qu'un agent peut appeler. Il n'existe aucun outil qui écrit l'argent ou
-- les données de référence : la seule voie est propose_action.
create table public.agent_tools (
  code        text primary key,                            -- read_email, lookup_directory, add_step, …
  description text not null,
  kind        text not null check (kind in ('read', 'write_trace', 'propose', 'network')),
  reads       text[] not null default '{}',                -- tables lues
  writes      text[] not null default '{}'                 -- tables écrites
);

create table public.agent_tool_grants (
  agent_code text references public.agents (code) on delete cascade,
  tool_code  text references public.agent_tools (code) on delete cascade,
  primary key (agent_code, tool_code)
);

-- -----------------------------------------------------------------------------
-- 3. Réglages et budget par entreprise
-- -----------------------------------------------------------------------------
create table public.org_agent_settings (
  organization_id      uuid references public.organizations (id) on delete cascade,
  agent_code           text references public.agents (code) on delete cascade,
  is_enabled           boolean not null default true,
  params               jsonb not null default '{}',
  monthly_token_limit  bigint,                             -- null = pas de limite
  primary key (organization_id, agent_code)
);

-- -----------------------------------------------------------------------------
-- 4. File de travail : une ligne = une unité de travail pour un agent
-- -----------------------------------------------------------------------------
create table public.agent_tasks (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid not null references public.organizations (id) on delete cascade,
  agent_code       text not null references public.agents (code),
  kind             text not null,                          -- analyse_email, verify_iban, review, explain, …
  event_id         uuid references public.events (id) on delete cascade,
  investigation_id uuid references public.investigations (id) on delete cascade,
  parent_task_id   uuid references public.agent_tasks (id) on delete set null,   -- passage de relais entre agents
  input            jsonb not null default '{}',            -- identifiants seulement ; le worker lit les lignes lui-même
  output           jsonb,
  status           text not null default 'queued'
                   check (status in ('queued', 'running', 'done', 'failed', 'dead', 'cancelled')),
  priority         int not null default 0,
  attempts         int not null default 0,
  max_attempts     int not null default 3,
  run_after        timestamptz not null default now(),
  locked_by        text,
  locked_until     timestamptz,
  idempotency_key  text not null,                          -- ex. event_id || ':' || agent_code || ':' || kind
  last_error       text,
  created_at       timestamptz not null default now(),
  started_at       timestamptz,
  finished_at      timestamptz,
  unique (organization_id, idempotency_key)
);
create index agent_tasks_claim on public.agent_tasks (priority desc, created_at) where status = 'queued';
create index agent_tasks_stuck on public.agent_tasks (locked_until) where status = 'running';
create index agent_tasks_investigation on public.agent_tasks (investigation_id);

-- Prise atomique d'une tâche : plusieurs workers peuvent appeler en même temps sans
-- prendre la même. Reprend aussi les tâches dont le worker est mort (bail expiré).
-- Échec = fermé : une tâche en cours dont le bail a expiré alors qu'elle a déjà utilisé
-- tous ses essais (worker mort pendant le dernier) passe à « dead » au lieu de rester
-- « running » pour toujours ; le worker doit ensuite la montrer à une personne.
create or replace function public.claim_agent_task(
  p_worker text, p_agent_codes text[], p_lease interval default interval '2 minutes'
) returns setof public.agent_tasks
language sql security definer set search_path = public
as $$
  update public.agent_tasks d
     set status = 'dead', locked_by = null, locked_until = null, finished_at = now(),
         last_error = coalesce(d.last_error, 'Bail expiré au dernier essai (worker arrêté)')
   where d.status = 'running' and d.locked_until < now() and d.attempts >= d.max_attempts
     and d.agent_code = any (p_agent_codes);

  update public.agent_tasks t
     set status = 'running', locked_by = p_worker, locked_until = now() + p_lease,
         attempts = t.attempts + 1, started_at = coalesce(t.started_at, now())
   where t.id = (
     select c.id from public.agent_tasks c
      where c.agent_code = any (p_agent_codes)
        and c.attempts < c.max_attempts
        and ( (c.status = 'queued'  and c.run_after <= now())
           or (c.status = 'running' and c.locked_until < now()) )
      order by c.priority desc, c.created_at
      for update skip locked
      limit 1 )
  returning t.*;
$$;

-- Échec = fermé : une tâche qui a utilisé tous ses essais passe à « dead ». Le worker doit
-- alors laisser l'enquête dans un état visible (une alerte), jamais laisser passer le paiement.
create or replace function public.fail_agent_task(p_task uuid, p_error text, p_retry_in interval default interval '30 seconds')
returns void
language sql security definer set search_path = public
as $$
  update public.agent_tasks
     set status = case when attempts >= max_attempts then 'dead' else 'queued' end,
         run_after = now() + p_retry_in, locked_by = null, locked_until = null,
         last_error = left(p_error, 2000),
         finished_at = case when attempts >= max_attempts then now() else null end
   where id = p_task;
$$;

revoke all on function public.claim_agent_task(text, text[], interval) from public, anon, authenticated;
grant execute on function public.claim_agent_task(text, text[], interval) to service_role;
revoke all on function public.fail_agent_task(uuid, text, interval) from public, anon, authenticated;
grant execute on function public.fail_agent_task(uuid, text, interval) to service_role;

-- -----------------------------------------------------------------------------
-- 5. Trace d'exécution
-- -----------------------------------------------------------------------------
create table public.agent_runs (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid not null references public.organizations (id) on delete cascade,
  task_id          uuid not null references public.agent_tasks (id) on delete cascade,
  agent_code       text not null references public.agents (code),
  prompt_version   int,
  model            text not null,
  status           text not null default 'running' check (status in ('running', 'ok', 'error', 'refused')),
  input_tokens     int not null default 0,
  output_tokens    int not null default 0,
  cost_eur         numeric(10, 5) not null default 0,
  injection_suspected boolean not null default false,      -- le contenu entrant a tenté d'instruire l'agent (ATK-14)
  error            text,
  started_at       timestamptz not null default now(),
  finished_at      timestamptz
);
create index agent_runs_task on public.agent_runs (task_id);
create index agent_runs_org_month on public.agent_runs (organization_id, started_at);

create table public.agent_tool_calls (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid not null references public.organizations (id) on delete cascade,
  run_id           uuid not null references public.agent_runs (id) on delete cascade,
  tool_code        text not null references public.agent_tools (code),
  arguments        jsonb not null default '{}',            -- identifiants et paramètres seulement, jamais un secret ni un IBAN complet
  result_summary   text,
  status           text not null check (status in ('ok', 'error', 'denied')),
  duration_ms      int,
  called_at        timestamptz not null default now()
);
create index agent_tool_calls_run on public.agent_tool_calls (run_id);

-- La trace visible reste investigation_steps (affichée en direct). Cette colonne dit quelle exécution a écrit l'étape.
alter table public.investigation_steps add column if not exists agent_run_id uuid references public.agent_runs (id) on delete set null;

-- -----------------------------------------------------------------------------
-- 6. Propositions : la seule façon pour un agent de demander un changement réel
-- -----------------------------------------------------------------------------
create table public.agent_proposals (
  id                 uuid primary key default gen_random_uuid(),
  organization_id    uuid not null references public.organizations (id) on delete cascade,
  run_id             uuid references public.agent_runs (id) on delete set null,
  investigation_id   uuid references public.investigations (id) on delete cascade,
  alert_id           uuid references public.alerts (id) on delete set null,
  action             text not null check (action in (
                       'hold_payment', 'release_payment', 'hold_bank_account', 'mark_bank_account_verified',
                       'call_back', 'send_verification_request', 'report_to_threat_base', 'escalate_to_manager')),
  entity_type        text not null,                        -- payments, bank_accounts, counterparties, …
  entity_id          uuid not null,
  payload            jsonb not null default '{}',
  reason             text not null,
  binding_hash       text not null,                        -- empreinte action + entité + payload, même idée que action_approvals
  status             text not null default 'proposed'
                     check (status in ('proposed', 'approved', 'rejected', 'expired', 'applied')),
  decided_by         uuid references public.organization_members (id) on delete set null,
  action_approval_id uuid references public.action_approvals (id) on delete set null,
  created_at         timestamptz not null default now(),
  decided_at         timestamptz,
  expires_at         timestamptz not null default now() + interval '24 hours'
);
create index agent_proposals_open on public.agent_proposals (organization_id) where status = 'proposed';

-- -----------------------------------------------------------------------------
-- 7. Mémoire et connaissances
-- -----------------------------------------------------------------------------
-- Notes de travail d'un agent sur un sujet d'une entreprise (complète behavior_profiles,
-- qui garde les habitudes chiffrées). Serveur uniquement.
create table public.agent_memory (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  subject_type    text not null,                           -- counterparty, contact, member, organization
  subject_id      uuid,
  key             text not null,
  value           jsonb not null,
  source_run_id   uuid references public.agent_runs (id) on delete set null,
  confirmed_by    uuid references public.organization_members (id) on delete set null,  -- null = déduit par un agent, non confirmé
  expires_at      timestamptz,
  updated_at      timestamptz not null default now(),
  unique (organization_id, subject_type, subject_id, key)
);

-- Textes de référence donnés aux agents. organization_id null = partagé (règles légales, procédures).
-- content_trust sépare ce qui est rédigé par nous de ce qui vient de l'extérieur : un texte
-- 'untrusted' est cité au modèle comme une donnée et ne peut jamais porter d'instruction.
create table public.agent_knowledge (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations (id) on delete cascade,
  kind            text not null,                           -- legal_rule, workflow, playbook, company_policy
  title           text not null,
  body            text not null,
  content_trust   text not null check (content_trust in ('curated', 'untrusted')),
  attack_type_id  text references public.attack_types (id),
  valid_until     date,
  updated_at      timestamptz not null default now()
);
create index agent_knowledge_org on public.agent_knowledge (organization_id, kind);

-- -----------------------------------------------------------------------------
-- 8. Jeu d'évaluation (partagé, serveur uniquement) : rejoué après chaque changement de prompt ou de modèle
-- -----------------------------------------------------------------------------
create table public.agent_eval_cases (
  id               text primary key,
  agent_code       text references public.agents (code) on delete cascade,
  attack_type_id   text references public.attack_types (id),   -- null = demande légitime
  input            jsonb not null,
  expected         jsonb not null                          -- niveau de risque, signaux, proposition attendus
);
create table public.agent_eval_results (
  case_id        text references public.agent_eval_cases (id) on delete cascade,
  prompt_version int not null,
  model          text not null,
  passed         boolean not null,
  detail         jsonb,
  run_at         timestamptz not null default now(),
  primary key (case_id, prompt_version, model, run_at)
);

-- -----------------------------------------------------------------------------
-- 9. Consommation par entreprise et par mois (budget de jetons).
--    security_invoker : la RLS de agent_runs s'applique à qui lit la vue.
-- -----------------------------------------------------------------------------
create view public.agent_usage_monthly with (security_invoker = true) as
  select organization_id, agent_code, date_trunc('month', started_at) as month,
         count(*) as runs, sum(input_tokens) as input_tokens, sum(output_tokens) as output_tokens,
         sum(cost_eur) as cost_eur
    from public.agent_runs group by 1, 2, 3;

-- -----------------------------------------------------------------------------
-- 10. RLS (aide existante : public.is_org_member, migration 0001)
-- -----------------------------------------------------------------------------
-- Bibliothèque partagée : lisible par tout utilisateur connecté, aucune écriture depuis le client.
alter table public.attack_types    enable row level security;
alter table public.signal_catalog  enable row level security;
alter table public.control_catalog enable row level security;
alter table public.attack_signals  enable row level security;
alter table public.attack_controls enable row level security;
alter table public.agents          enable row level security;
create policy "attaques: lecture"        on public.attack_types    for select to authenticated using (true);
create policy "signaux: lecture"         on public.signal_catalog  for select to authenticated using (true);
create policy "contrôles: lecture"       on public.control_catalog for select to authenticated using (true);
create policy "attaques-signaux: lecture"   on public.attack_signals  for select to authenticated using (true);
create policy "attaques-contrôles: lecture" on public.attack_controls for select to authenticated using (true);
create policy "agents: lecture"          on public.agents          for select to authenticated using (true);

-- Données d'entreprise lisibles (jamais modifiables) par ses membres depuis l'application.
alter table public.org_agent_settings enable row level security;
alter table public.agent_runs         enable row level security;
alter table public.agent_proposals    enable row level security;
alter table public.agent_knowledge    enable row level security;
create policy "réglages agents: lecture"  on public.org_agent_settings for select to authenticated using (public.is_org_member(organization_id));
create policy "exécutions: lecture"       on public.agent_runs         for select to authenticated using (public.is_org_member(organization_id));
create policy "propositions: lecture"     on public.agent_proposals    for select to authenticated using (public.is_org_member(organization_id));
create policy "connaissances: lecture"    on public.agent_knowledge    for select to authenticated
  using (organization_id is null or public.is_org_member(organization_id));

-- Serveur uniquement (RLS activée, aucune politique), comme action_approvals.
alter table public.agent_prompts      enable row level security;
alter table public.agent_tools        enable row level security;
alter table public.agent_tool_grants  enable row level security;
alter table public.agent_tasks        enable row level security;
alter table public.agent_tool_calls   enable row level security;
alter table public.agent_memory       enable row level security;
alter table public.agent_eval_cases   enable row level security;
alter table public.agent_eval_results enable row level security;
