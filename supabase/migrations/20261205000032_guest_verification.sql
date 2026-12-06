-- =============================================================================
-- 0020 — Confirmation SANS COMPTE (partenaires hors réseau)
-- -----------------------------------------------------------------------------
-- Quand le tiers d'une alerte n'est pas membre du Réseau Sentinelle mais qu'on
-- connaît un contact de confiance (contacts.is_verified), on lui envoie un lien à
-- usage unique (SMS ou mail). Il répond « C'est bien nous » / « Ce n'est pas nous »
-- sans créer de compte.
--
-- Sécurité :
--  - seul l'EMPREINTE SHA-256 du jeton est stockée (comme les invitations) ;
--  - l'invité ne lit JAMAIS via la RLS : la page publique passe par le serveur
--    (client admin), qui ne renvoie que le strict nécessaire ;
--  - les politiques existantes restent valables : le demandeur lit ses demandes,
--    target_org_id est simplement vide pour une demande « invité ».
-- =============================================================================

alter table public.verification_requests alter column target_org_id drop not null;

alter table public.verification_requests
  add column guest_contact_id uuid references public.contacts (id) on delete set null,
  add column guest_token_hash text unique,
  add column guest_channel    text check (guest_channel in ('email', 'sms')),
  add column guest_expires_at timestamptz;

-- Une demande vise soit une entreprise du réseau, soit un contact invité.
-- (On s'appuie sur l'empreinte du jeton plutôt que sur guest_contact_id seul :
-- supprimer le contact met guest_contact_id à NULL et ne doit pas être bloqué.)
alter table public.verification_requests
  add constraint verification_requests_target_or_guest
  check (target_org_id is not null or (guest_contact_id is not null or guest_token_hash is not null));

alter table public.verification_requests
  add constraint verification_requests_guest_complete
  check (guest_token_hash is null or (guest_channel is not null and guest_expires_at is not null));

-- Aucune politique pour anon : la RLS déjà active refuse toute lecture invitée.
