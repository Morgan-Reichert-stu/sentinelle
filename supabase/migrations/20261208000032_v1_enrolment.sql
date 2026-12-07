-- =============================================================================
-- 0032 — V1 : inscription par les partenaires de confiance uniquement
--
-- Décision produit (8 décembre 2026) : une entreprise (TPE / PME) ne s'inscrit plus seule.
-- Elle est inscrite par sa banque, son cabinet d'expertise comptable ou son assureur / courtier,
-- chacun vérifié À LA MAIN par l'équipe Sentinelle. L'attestation du partenaire remplace les
-- autres preuves d'identité ; le niveau vient de cette attestation, puis de la preuve DNS du domaine.
--
--  1. waitlist_requests : « Mon entreprise veut être protégée » (liste d'attente, sans compte).
--  2. Candidature des partenaires : fonction du contact, date, décision de l'équipe (motif, info demandée).
--  3. Inscription d'un client par un partenaire : cases d'attestation détaillées, expiration du lien.
--  4. Lien personne ⇄ entreprise « partner » (attesté par le partenaire qui a inscrit l'entreprise).
--  5. Plus de création d'entreprise depuis le navigateur : create_organization supprimée.
--  6. Purge : la liste d'attente est gardée 12 mois.
--
-- Écritures : code serveur uniquement (client admin). Aucune policy d'écriture.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. LISTE D'ATTENTE
-- -----------------------------------------------------------------------------
create table public.waitlist_requests (
  id               uuid primary key default gen_random_uuid(),
  siren            text not null check (siren ~ '^[0-9]{9}$'),
  company_name     text not null check (char_length(company_name) between 2 and 200),
  contact_name     text not null check (char_length(contact_name) between 2 and 120),
  email            text not null check (char_length(email) between 5 and 254),
  partner_hint     text check (char_length(partner_hint) <= 120),       -- « Qui est votre banque / votre cabinet ? »
  consent_version  text not null check (char_length(consent_version) between 1 and 40),
  status           text not null default 'new' check (status in ('new', 'contacted', 'closed')),
  created_at       timestamptz not null default now(),
  unique (siren, email)
);
create index waitlist_requests_created on public.waitlist_requests (created_at desc);

alter table public.waitlist_requests enable row level security;
-- Serveur seulement (console d'équipe) : aucune policy, aucun privilège pour le navigateur.
revoke all on public.waitlist_requests from anon, authenticated;

comment on table public.waitlist_requests is
  'Entreprises qui demandent à être protégées sans partenaire équipé. Lue par l''équipe (/admin/liste-attente). Gardée 12 mois.';

-- -----------------------------------------------------------------------------
-- 2. CANDIDATURE DES PARTENAIRES (vérifiée à la main dans /admin/partenaires)
-- -----------------------------------------------------------------------------
alter table public.organizations drop constraint if exists organizations_partner_status_check;
alter table public.organizations add constraint organizations_partner_status_check
  check (partner_status in ('none', 'pending', 'info_requested', 'approved', 'rejected'));

alter table public.organizations
  add column if not exists partner_contact_role text check (char_length(partner_contact_role) <= 120),
  add column if not exists partner_applied_at   timestamptz,
  add column if not exists partner_review_note  text check (char_length(partner_review_note) <= 1000),
  add column if not exists partner_reviewed_at  timestamptz,
  add column if not exists partner_reviewed_by  uuid references auth.users (id) on delete set null;

create index if not exists organizations_partner_pending on public.organizations (partner_applied_at)
  where kind <> 'company' and partner_status in ('pending', 'info_requested');

-- -----------------------------------------------------------------------------
-- 3. INSCRIPTION D'UN CLIENT PAR UN PARTENAIRE AGRÉÉ
-- -----------------------------------------------------------------------------
alter table public.partner_portfolios
  add column if not exists attest_director  boolean not null default false,  -- identité du dirigeant vérifiée
  add column if not exists attest_client    boolean not null default false,  -- l'entreprise est notre cliente
  add column if not exists token_expires_at timestamptz;

-- -----------------------------------------------------------------------------
-- 4. LIEN PERSONNE ⇄ ENTREPRISE ATTESTÉ PAR LE PARTENAIRE
-- -----------------------------------------------------------------------------
alter table public.organization_members drop constraint if exists organization_members_org_link_method_check;
alter table public.organization_members add constraint organization_members_org_link_method_check
  check (org_link_method in ('registry', 'registry_claim', 'delegation', 'mail', 'partner'));

-- -----------------------------------------------------------------------------
-- 5. PLUS DE CRÉATION D'ENTREPRISE DEPUIS LE NAVIGATEUR
--    Entreprises : créées par le serveur à l'inscription par un partenaire agréé.
--    Partenaires : créés par le serveur à la candidature (statut « pending »).
-- -----------------------------------------------------------------------------
drop function if exists public.create_organization(text, text);

-- -----------------------------------------------------------------------------
-- 6. DURÉES DE CONSERVATION : liste d'attente 12 mois
-- -----------------------------------------------------------------------------
create or replace function public.purge_expired_personal_data()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  n_rate int; n_news int; n_disp int; n_codes int; n_threats int;
  n_mails int; n_inv int; n_alerts int; n_audit int; n_devices int;
  n_decided int; n_unsub int; n_consents int; n_wait int;
begin
  -- Limites d'usage : 1 jour
  delete from public.rate_limits where window_start < now() - interval '1 day';
  get diagnostics n_rate = row_count;
  -- Lettre : demandes jamais confirmées, 30 jours
  delete from public.newsletter_subscribers
   where status = 'pending' and coalesce(consent_requested_at, created_at) < now() - interval '30 days';
  get diagnostics n_news = row_count;
  -- Lettre : adresse désinscrite gardée 3 ans pour ne plus écrire, puis supprimée
  delete from public.newsletter_subscribers
   where status = 'unsubscribed' and coalesce(unsubscribed_at, created_at) < now() - interval '3 years';
  get diagnostics n_unsub = row_count;
  -- Contestations publiques dont l'adresse n'a jamais été confirmée : 30 jours
  delete from public.reputation_disputes
   where status = 'pending_email' and created_at < now() - interval '30 days';
  get diagnostics n_disp = row_count;
  -- Contestations décidées : 5 ans après la décision
  delete from public.reputation_disputes
   where status in ('accepted', 'rejected') and decided_at < now() - interval '5 years';
  get diagnostics n_decided = row_count;
  -- Codes à usage unique : 30 jours après expiration
  delete from public.signup_challenges where expires_at < now() - interval '30 days';
  get diagnostics n_codes = row_count;
  -- Base de menaces : 24 mois sans nouveau signalement (sauf contestation en cours)
  delete from public.reputation_entries r
   where r.last_seen < now() - interval '24 months'
     and not exists (select 1 from public.reputation_disputes d where d.entry_id = r.id and d.status in ('open', 'in_review'));
  get diagnostics n_threats = row_count;
  -- Mails et métadonnées analysés : 13 mois
  delete from public.emails where coalesce(received_at, created_at) < now() - interval '13 months';
  get diagnostics n_mails = row_count;
  -- Enquêtes (et leurs alertes, étapes) : 3 ans, sauf alerte encore ouverte
  delete from public.investigations i
   where coalesce(i.completed_at, i.started_at) < now() - interval '3 years'
     and not exists (select 1 from public.alerts a where a.investigation_id = i.id and a.status = 'open');
  get diagnostics n_inv = row_count;
  -- Alertes closes sans enquête : 3 ans
  delete from public.alerts
   where investigation_id is null and status <> 'open'
     and coalesce(resolved_at, created_at) < now() - interval '3 years';
  get diagnostics n_alerts = row_count;
  -- Journal d'audit : 12 mois
  delete from public.audit_logs where created_at < now() - interval '12 months';
  get diagnostics n_audit = row_count;
  -- Appareils déconnectés : 12 mois après la déconnexion
  delete from public.user_devices where revoked_at is not null and revoked_at < now() - interval '12 months';
  get diagnostics n_devices = row_count;
  -- Preuves d'acceptation : 5 ans après la fermeture du compte
  delete from public.consent_records where user_id is null and coalesce(account_closed_at, created_at) < now() - interval '5 years';
  get diagnostics n_consents = row_count;
  -- Liste d'attente : 12 mois
  delete from public.waitlist_requests where created_at < now() - interval '12 months';
  get diagnostics n_wait = row_count;
  return jsonb_build_object(
    'rate_limits', n_rate, 'newsletter_pending', n_news, 'newsletter_unsubscribed', n_unsub,
    'disputes_unconfirmed', n_disp, 'disputes_decided', n_decided, 'signup_codes', n_codes,
    'threat_entries', n_threats, 'emails', n_mails, 'investigations', n_inv, 'alerts', n_alerts,
    'audit_logs', n_audit, 'devices', n_devices, 'consents', n_consents, 'waitlist', n_wait);
end;
$$;
revoke all on function public.purge_expired_personal_data() from public, anon, authenticated;
grant execute on function public.purge_expired_personal_data() to service_role;
