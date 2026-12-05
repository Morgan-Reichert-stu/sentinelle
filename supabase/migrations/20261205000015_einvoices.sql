-- =============================================================================
-- 0015 — Factures électroniques reçues (réforme : réception obligatoire depuis
--   le 1er septembre 2026, émission pour les PME/TPE au 1er septembre 2027).
--   Sentinelle ne transporte pas les factures (rôle des plateformes agréées) :
--   il reçoit une copie des données et vérifie qu'on paiera la bonne personne.
-- =============================================================================
alter table public.invoices
  add column payment_iban text,                       -- IBAN indiqué sur la facture (données structurées)
  add column source text not null default 'manual' check (source in ('manual', 'import', 'einvoice')),
  add column platform text,                           -- plateforme agréée d'origine
  add column einvoice_format text check (einvoice_format in ('factur-x', 'ubl', 'cii'));
