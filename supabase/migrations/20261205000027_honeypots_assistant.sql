-- =============================================================================
-- 0027 — PIÈGES (honeypots passifs) et ASSISTANT (console + WhatsApp). Additif, rejouable.
--   Pièges : adresse mail piège, lien piège, IBAN leurre. Ils OBSERVENT seulement :
--   Sentinelle ne répond jamais à un attaquant et n'engage aucun échange avec lui.
--   Assistant : historique des questions/réponses, visible par la personne seule.
-- =============================================================================
create table if not exists public.honeypots (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  kind            text not null check (kind in ('email', 'link', 'iban')),
  value           text not null,                 -- adresse piège, jeton du lien, IBAN leurre (sans espaces)
  label           text not null,                 -- où il est posé (« pied de page du site », « RIB leurre dans le dossier partagé »)
  is_active       boolean not null default true,
  simulated       boolean not null default false, -- IBAN leurre fictif de démo
  created_by      uuid references public.organization_members (id) on delete set null,
  created_at      timestamptz not null default now(),
  last_hit_at     timestamptz,
  hits            integer not null default 0,
  unique (kind, value)
);
create index if not exists honeypots_org on public.honeypots (organization_id, kind) where is_active;

create table if not exists public.honeypot_hits (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  honeypot_id     uuid not null references public.honeypots (id) on delete cascade,
  occurred_at     timestamptz not null default now(),
  source          text not null check (source in ('email', 'invoice', 'payment', 'bank_account', 'link')),
  entity_id       uuid,                          -- mail / facture / paiement concerné
  alert_id        uuid references public.alerts (id) on delete set null,
  details         jsonb not null default '{}'    -- expéditeur, navigateur ; jamais d'adresse IP en clair
);
create index if not exists honeypot_hits_org on public.honeypot_hits (organization_id, occurred_at desc);

create table if not exists public.assistant_messages (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  member_id       uuid not null references public.organization_members (id) on delete cascade,
  channel         text not null check (channel in ('console', 'whatsapp')),
  role            text not null check (role in ('user', 'assistant')),
  body            text not null,
  intent          text,
  created_at      timestamptz not null default now()
);
create index if not exists assistant_messages_member on public.assistant_messages (member_id, created_at desc);

alter table public.honeypots          enable row level security;
alter table public.honeypot_hits      enable row level security;
alter table public.assistant_messages enable row level security;
drop policy if exists "pièges : lecture" on public.honeypots;
create policy "pièges : lecture" on public.honeypots for select to authenticated using (public.is_org_member(organization_id));
drop policy if exists "déclenchements : lecture" on public.honeypot_hits;
create policy "déclenchements : lecture" on public.honeypot_hits for select to authenticated using (public.is_org_member(organization_id));
-- L'historique de l'assistant n'est lisible que par la personne qui a posé les questions
drop policy if exists "assistant : mon historique" on public.assistant_messages;
create policy "assistant : mon historique" on public.assistant_messages for select to authenticated
  using (member_id in (select m.id from public.organization_members m where m.user_id = auth.uid() and m.is_active));

-- Outil de l'agent vérificateur d'identité : comparer une situation aux pièges de l'entreprise
insert into public.agent_tools (code, description, kind, reads, writes) values
  ('check_honeypots', 'Compare the situation with the company''s passive traps (trap address, decoy IBAN). Observes only', 'read', array['honeypots']::text[], array[]::text[])
on conflict do nothing;
insert into public.agent_tool_grants (agent_code, tool_code) values ('identity_verifier', 'check_honeypots') on conflict do nothing;
