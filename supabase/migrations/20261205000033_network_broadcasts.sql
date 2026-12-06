-- =============================================================================
-- 0021 — ALERTE DE QUARTIER (alerte réseau collective)
-- -----------------------------------------------------------------------------
-- Quand une entreprise confirme une fraude (faux IBAN, domaine sosie, faux
-- expéditeur) au nom d'un partenaire X, toutes les autres entreprises du réseau
-- qui ont X dans leurs tiers sont prévenues dans « À traiter ».
--
-- Confidentialité :
--  - on ne stocke JAMAIS qui a signalé (aucune colonne « reporter ») ;
--  - identifiants affichables uniquement MASQUÉS (IBAN « FR76 •••• •••• 1234 ») ;
--    le domaine sosie est montré en entier : c'est lui qu'il faut reconnaître ;
--  - la déduplication s'appuie sur des empreintes SHA-256, pas sur les valeurs.
-- =============================================================================

create table public.network_broadcasts (
  id                  uuid primary key default gen_random_uuid(),
  organization_id     uuid not null references public.organizations (id) on delete cascade, -- destinataire
  counterparty_id     uuid references public.counterparties (id) on delete cascade,         -- la fiche tiers CHEZ le destinataire
  category            text not null check (category in ('fake_rib', 'ceo_fraud', 'phishing', 'fake_advisor', 'investment_scam', 'other')),
  title               text not null check (char_length(title) <= 300),
  body                text not null check (char_length(body) <= 2000),
  identifiers_masked  jsonb not null default '[]',   -- [{ kind, display, role: 'fraud' | 'certified' }]
  identifier_hashes   text[] not null default '{}',  -- empreintes (déduplication 30 jours)
  holds_fraud_iban    boolean not null default false, -- le faux IBAN figure déjà dans la fiche du destinataire
  status              text not null default 'open' check (status in ('open', 'dismissed')),
  dismissed_by        uuid references auth.users (id) on delete set null,
  dismissed_at        timestamptz,
  created_at          timestamptz not null default now()
);
create index on public.network_broadcasts (organization_id, status, created_at desc);
create index on public.network_broadcasts (organization_id, counterparty_id, created_at desc);

alter table public.network_broadcasts enable row level security;

-- Lecture : membres de l'entreprise destinataire
create policy "alertes réseau: lecture" on public.network_broadcasts
  for select using (public.is_org_member(organization_id));
-- Mise à jour : membres de l'entreprise destinataire, statut uniquement (voir grant)
create policy "alertes réseau: marquer lu" on public.network_broadcasts
  for update using (public.is_org_member(organization_id))
  with check (public.is_org_member(organization_id));
-- Aucune politique d'insertion : seules les écritures serveur (service_role) créent des alertes.

revoke update on public.network_broadcasts from authenticated, anon;
grant update (status, dismissed_by, dismissed_at) on public.network_broadcasts to authenticated;
