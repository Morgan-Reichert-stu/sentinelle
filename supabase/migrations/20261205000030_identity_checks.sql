-- =============================================================================
-- 0018 — Vérifications d'identité renforcées
--   1. Dirigeant : correspondance au Registre national des entreprises (RNE) ET
--      preuve d'identité de la personne (méthode choisie). Seul le résultat est
--      gardé : aucune pièce d'identité ni selfie n'est stocké.
--   2. Fournisseurs : attestation de vigilance URSSAF (obligatoire au-delà de
--      5 000 € HT de prestations), vérifiée par son code de sécurité.
-- =============================================================================
alter table public.organizations
  add column representative_registry_match boolean not null default false,
  add column representative_role text,                         -- « Président de SAS »…
  add column representative_identity_method text check (representative_identity_method in ('digital_id', 'id_document', 'partner')),
  add column representative_identity_at timestamptz;

alter table public.counterparties
  add column urssaf_status text check (urssaf_status in ('valid', 'expired', 'invalid')),
  add column urssaf_checked_at timestamptz,
  add column urssaf_valid_until date;

-- Reprise : dirigeants déjà déclarés pour les entreprises fictives de la démo (registre de démonstration)
update public.organizations
  set representative_registry_match = true, representative_role = 'Représentant légal'
  where representative_name is not null
    and siren in ('912345675', '812456788', '833123458', '792456121', '841339716', '904123577', '881234561', '793456120');

-- Démo : attestations URSSAF des fournisseurs fictifs (TRR et CloudNet en règle, Bureau Plus expirée)
update public.counterparties set urssaf_status = 'valid', urssaf_checked_at = now() - interval '60 days', urssaf_valid_until = (now() + interval '120 days')::date
  where siren in ('812456788', '833123458') and kind = 'supplier';
update public.counterparties set urssaf_status = 'valid', urssaf_checked_at = now() - interval '190 days', urssaf_valid_until = (now() - interval '10 days')::date
  where siren = '792456121' and kind = 'supplier';
