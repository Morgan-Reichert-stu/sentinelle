-- =============================================================================
-- 0013 — Partenaires AGRÉÉS : seul un partenaire dont l'habilitation est vérifiée
--   peut équiper des clients et attester leurs données.
--   Cabinet : inscription à l'Ordre des experts-comptables ; assureur / courtier :
--   numéro ORIAS ; banque : agrément de l'ACPR.
-- =============================================================================
alter table public.organizations
  add column partner_registration text,                              -- n° d'inscription / d'agrément
  add column partner_status text not null default 'none'
    check (partner_status in ('none', 'pending', 'approved', 'rejected')),
  add column partner_approved_at timestamptz;

alter table public.partner_portfolios
  add column via text not null default 'partner' check (via in ('partner', 'bank_account_opening'));
