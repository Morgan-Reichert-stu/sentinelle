-- =============================================================================
-- 0025 — SECRETS DES CONNECTEURS (jeton d'accès à une messagerie…). Additif, rejouable.
--   Le jeton est chiffré (AES-256-GCM) avant d'être écrit ici.
--   Table sans politique RLS : serveur seulement, jamais lisible depuis le navigateur.
-- =============================================================================
create table if not exists public.integration_secrets (
  organization_id uuid not null references public.organizations (id) on delete cascade,
  provider        text not null,
  ciphertext      text not null,
  account_email   text,
  connected_by    uuid references public.organization_members (id) on delete set null,
  created_at      timestamptz not null default now(),
  primary key (organization_id, provider)
);
alter table public.integration_secrets enable row level security;
