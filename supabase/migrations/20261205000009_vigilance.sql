-- =============================================================================
-- 0009 — Niveau de vigilance par entreprise (seuil d'alerte).
--   Détendu = 55, Équilibré = 40 (défaut), Strict = 25.
-- =============================================================================
alter table public.organizations
  add column alert_threshold int not null default 40 check (alert_threshold between 15 and 80);
