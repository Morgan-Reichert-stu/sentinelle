-- =============================================================================
-- 0023 — CONSERVATION DES MAILS : le texte d'un mail est effacé après un délai
--        (EMAIL_BODY_RETENTION_DAYS, 90 jours par défaut). Additif, rejouable.
--   Restent : expéditeur, objet, date et constats de l'analyse (preuves d'une alerte).
--   Ne sont pas effacés : les mails d'une alerte ouverte ou d'une fraude confirmée.
-- =============================================================================
alter table public.emails add column if not exists body_erased_at timestamptz;
create index if not exists emails_retention_idx on public.emails (received_at) where body_erased_at is null;
