-- =============================================================================
-- 0022 — ENTRAÎNEMENT DE L'AGENT (à la demande, jamais en continu)
-- -----------------------------------------------------------------------------
-- L'agent apprend des décisions de l'entreprise (alertes confirmées « fraude »,
-- jugées « légitimes » ou écartées, analyses restées sous le seuil) et PROPOSE
-- des réglages : poids d'une règle, seuil d'alerte, idées de nouvelles règles.
-- Une personne habilitée (rules.manage) accepte ou refuse : l'agent n'applique rien.
-- Aucun contenu de mail n'est stocké ici : seulement des compteurs et des codes de règles.
-- =============================================================================

create table public.agent_trainings (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  started_by      uuid references auth.users (id) on delete set null,
  engine          text not null default 'stats' check (engine in ('stats', 'llm')),
  positives       int not null default 0,  -- fraudes confirmées
  negatives       int not null default 0,  -- légitimes, écartées, analyses sous le seuil
  analysed        int not null default 0,  -- analyses lues
  summary         text not null default '' check (char_length(summary) <= 2000),
  metrics         jsonb not null default '{}', -- précision du réglage actuel, par règle
  created_at      timestamptz not null default now()
);
create index on public.agent_trainings (organization_id, created_at desc);

create table public.rule_suggestions (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  training_id     uuid not null references public.agent_trainings (id) on delete cascade,
  kind            text not null check (kind in ('weight', 'threshold', 'disable', 'idea')),
  rule_code       text,                    -- null pour le seuil et les idées
  current_value   int,
  suggested_value int,
  title           text not null check (char_length(title) <= 200),
  rationale       text not null check (char_length(rationale) <= 1200),
  evidence        jsonb not null default '{}', -- compteurs qui justifient la proposition
  status          text not null default 'proposed' check (status in ('proposed', 'applied', 'dismissed')),
  decided_by      uuid references auth.users (id) on delete set null,
  decided_at      timestamptz,
  created_at      timestamptz not null default now()
);
create index on public.rule_suggestions (organization_id, status, created_at desc);

alter table public.agent_trainings enable row level security;
alter table public.rule_suggestions enable row level security;

-- Lecture : membres de l'entreprise. Écriture : serveur uniquement (actions contrôlées par rules.manage).
create policy "entraînements: lecture" on public.agent_trainings
  for select using (public.is_org_member(organization_id));
create policy "propositions de réglage: lecture" on public.rule_suggestions
  for select using (public.is_org_member(organization_id));
