-- =============================================================================
-- 0023 — VÉRIFICATION DU COMPTE à l'inscription (étapes 4 à 6)
--   4. Identité de la personne (méthode : identité numérique, pièce + selfie, attestation partenaire)
--   5. Lien avec l'entreprise (registre national des entreprises, délégation du dirigeant, code par courrier)
--   6. Téléphone de confiance vérifié
-- Seul le RÉSULTAT est gardé : aucune pièce d'identité, aucun selfie, aucun code en clair.
-- Écriture : serveur uniquement (actions contrôlées) ; lecture : la personne et son entreprise.
-- =============================================================================
alter table public.organization_members
  add column identity_method text check (identity_method in ('digital_id', 'id_document', 'partner')),
  add column identity_verified_at timestamptz,
  add column org_link_method text check (org_link_method in ('registry', 'delegation', 'mail')),
  add column org_link_verified_at timestamptz,
  add column phone_verified_at timestamptz,
  -- Déclaré à l'inscription : rôle (représentant légal ou mandaté), dirigeant qui a délégué, attestation sur l'honneur
  add column signup_claim text check (signup_claim in ('representative', 'mandated')),
  add column mandate_name text,
  add column mandate_email text,
  add column honor_statement_at timestamptz,
  -- Indices relevés à l'inscription (ex. domaine créé il y a quelques jours) : vérifiés de plus près
  add column signup_signals jsonb not null default '[]'::jsonb;

-- Codes à usage unique de l'inscription (courrier au siège, SMS, délégation) : empreintes seulement
create table public.signup_challenges (
  id              uuid primary key default gen_random_uuid(),
  member_id       uuid not null references public.organization_members (id) on delete cascade,
  kind            text not null check (kind in ('mail', 'sms', 'delegation')),
  target          text,                 -- numéro (masqué à l'affichage) ou adresse du dirigeant
  code_hash       text not null,
  attempts        int not null default 0,
  expires_at      timestamptz not null,
  used_at         timestamptz,
  created_at      timestamptz not null default now()
);
create index on public.signup_challenges (member_id, kind, created_at desc);
alter table public.signup_challenges enable row level security;
-- Aucune politique : table réservée au serveur.

-- Les comptes existants (démo) sont considérés comme vérifiés
update public.organization_members
  set identity_method = coalesce(identity_method, 'partner'), identity_verified_at = coalesce(identity_verified_at, now()),
      org_link_method = coalesce(org_link_method, 'registry'), org_link_verified_at = coalesce(org_link_verified_at, now())
  where user_id is not null;
