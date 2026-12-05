-- =============================================================================
-- 0005 — INTÉGRATIONS : outils connectés, correspondance des identifiants
--        externes (anti-doublons), clés d'API pour l'API publique.
-- =============================================================================

-- Outils connectés par entreprise (CRM, compta, messagerie, banque, API…)
create table public.integrations (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid not null references public.organizations (id) on delete cascade,
  provider         text not null,              -- 'api', 'demo-crm', 'hubspot', 'pennylane'…
  status           text not null default 'active' check (status in ('active', 'paused', 'error', 'revoked')),
  settings         jsonb not null default '{}', -- jamais de secret ici (coffre dédié en production)
  last_sync_at     timestamptz,
  last_error       text,
  created_at       timestamptz not null default now(),
  unique (organization_id, provider)
);

-- Lien entre nos objets et ceux de chaque outil : « ce tiers = l'entreprise 4815 dans le CRM »
create table public.external_refs (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid not null references public.organizations (id) on delete cascade,
  provider         text not null,
  entity_type      text not null check (entity_type in ('counterparty', 'contact', 'bank_account', 'email', 'payment', 'invoice')),
  entity_id        uuid not null,
  external_id      text not null check (char_length(external_id) between 1 and 200),
  created_at       timestamptz not null default now(),
  unique (organization_id, provider, entity_type, external_id)
);
create index on public.external_refs (entity_type, entity_id);

-- Clés d'API : seule l'empreinte est stockée ; la clé n'est montrée qu'une fois
create table public.api_keys (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid not null references public.organizations (id) on delete cascade,
  name             text not null check (char_length(name) between 1 and 80),
  prefix           text not null,               -- début de la clé, pour la reconnaître
  key_hash         text not null unique,
  scopes           text[] not null default '{events:write,checks:read}',
  created_by       uuid references public.organization_members (id) on delete set null,
  last_used_at     timestamptz,
  revoked_at       timestamptz,
  created_at       timestamptz not null default now()
);

-- La source 'api' et 'connector' pour les IBAN reçus d'un outil tiers
alter table public.bank_accounts drop constraint bank_accounts_source_check;
alter table public.bank_accounts add constraint bank_accounts_source_check
  check (source in ('manual', 'import', 'email', 'api', 'connector'));

-- -----------------------------------------------------------------------------
-- RLS : lecture par les membres, gestion par les administrateurs.
-- L'API publique écrit côté serveur après vérification de la clé.
-- -----------------------------------------------------------------------------
alter table public.integrations  enable row level security;
alter table public.external_refs enable row level security;
alter table public.api_keys      enable row level security;

create policy "intégrations: lecture" on public.integrations
  for select using (public.is_org_member(organization_id));
create policy "intégrations: gestion admin" on public.integrations
  for all using (public.has_org_role(organization_id, array['owner','admin']::public.member_role[]))
  with check (public.has_org_role(organization_id, array['owner','admin']::public.member_role[]));

create policy "références: lecture" on public.external_refs
  for select using (public.is_org_member(organization_id));

create policy "clés: lecture admin" on public.api_keys
  for select using (public.has_org_role(organization_id, array['owner','admin']::public.member_role[]));
create policy "clés: gestion admin" on public.api_keys
  for all using (public.has_org_role(organization_id, array['owner','admin']::public.member_role[]))
  with check (public.has_org_role(organization_id, array['owner','admin']::public.member_role[]));
