-- =============================================================================
-- 0011 — Annuaire des entreprises (base Sirene de l'INSEE, données publiques).
--   Une ligne par entreprise (SIREN). Fiche « non revendiquée » tant qu'aucune
--   organisation Sentinelle ne porte ce SIREN.
--   Minimisation : personnes morales uniquement, unités diffusibles uniquement,
--   aucun nom de dirigeant stocké.
-- =============================================================================
create extension if not exists pg_trgm with schema extensions;

create table public.directory_companies (
  siren              text primary key check (siren ~ '^[0-9]{9}$'),
  name               text not null,
  legal_form_code    text,
  naf_code           text,
  naf_section        text,
  address            text,
  postal_code        text,
  city               text,
  department         text,
  created_on         date,
  size_category      text,          -- PME, ETI, GE
  employees_band     text,          -- tranche d'effectif INSEE
  source             text not null default 'sirene' check (source in ('sirene')),
  source_updated_at  timestamptz,
  imported_at        timestamptz not null default now()
);
create index directory_companies_name_trgm on public.directory_companies using gin (lower(name) extensions.gin_trgm_ops);
create index on public.directory_companies (department);

alter table public.directory_companies enable row level security;
-- Données publiques : lisibles par tout utilisateur connecté ; écriture réservée à l'import (service_role).
create policy "annuaire: lecture" on public.directory_companies for select to authenticated using (true);
