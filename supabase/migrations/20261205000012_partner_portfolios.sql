-- =============================================================================
-- 0012 — Espace partenaire : cabinets comptables, assureurs, banques.
--   Un partenaire suit la protection de ses clients (portefeuille), UNIQUEMENT
--   avec l'accord du client, et ne voit que des indicateurs agrégés (niveau,
--   nombre d'alertes, score) — jamais les mails, IBAN ou montants détaillés.
--   La banque peut attester à l'ouverture du compte (SIREN, dirigeant, IBAN).
-- =============================================================================
alter table public.organizations
  add column kind text not null default 'company' check (kind in ('company', 'accountant', 'insurer', 'bank'));

create table public.partner_portfolios (
  id                uuid primary key default gen_random_uuid(),
  partner_org_id    uuid not null references public.organizations (id) on delete cascade,
  client_org_id     uuid references public.organizations (id) on delete cascade,  -- null tant que le client n'a pas d'espace
  siren             text check (siren ~ '^[0-9]{9}$'),
  company_name      text not null,
  email             text,
  status            text not null default 'invited' check (status in ('invited', 'pending', 'active', 'declined', 'revoked')),
  -- Attestation bancaire (ouverture de compte) : appliquée à l'acceptation du client
  attest_identity   boolean not null default false,
  attest_iban       text,
  attest_iban_bank  text,
  token_hash        text unique,
  invited_by        uuid references public.organization_members (id) on delete set null,
  created_at        timestamptz not null default now(),
  responded_at      timestamptz,
  unique (partner_org_id, client_org_id)
);
create index on public.partner_portfolios (client_org_id, status);

alter table public.partner_portfolios enable row level security;
-- Le partenaire voit son portefeuille ; le client voit qui le suit (et peut répondre via le serveur).
create policy "portefeuille: partenaire" on public.partner_portfolios for select using (public.is_org_member(partner_org_id));
create policy "portefeuille: client" on public.partner_portfolios for select using (client_org_id is not null and public.is_org_member(client_org_id));
-- Écritures : uniquement par le serveur (contrôles d'accord et d'attestation).
