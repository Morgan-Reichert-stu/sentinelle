-- =============================================================================
-- 0026 — Preuves de consentement et contestation publique
--
-- 1. consent_records : acceptation des conditions d'utilisation et accord donné
--    à un partenaire, avec date et version (RGPD art. 7(1) : pouvoir démontrer).
-- 2. Lettre mensuelle : double inscription (statut « pending » jusqu'au clic
--    dans le mail), preuve conservée (version du texte, dates).
-- 3. Base de menaces : contestation SANS compte (canal public, adresse vérifiée
--    par lien), statut « in_review » (« en examen ») qui SUSPEND l'effet de
--    l'entrée (RGPD art. 18(1)(a)), issue tracée (retirée / maintenue),
--    lien d'examen pour l'équipe et file des demandes en retard (délai d'un mois).
-- 4. (sections 5 à 8) Preuves gardées 5 ans après la fermeture du compte, export par personne
--    (art. 15 et 20), purge quotidienne de toutes les durées publiées.
--
-- Écritures : code serveur uniquement (client admin). Aucune policy d'écriture.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. CONSENTEMENTS (journal en ajout seul)
-- -----------------------------------------------------------------------------
create table public.consent_records (
  id                    uuid primary key default gen_random_uuid(),
  user_id               uuid not null references auth.users (id) on delete cascade,
  organization_id       uuid references public.organizations (id) on delete set null,
  subject               text not null check (subject in ('terms', 'partner_access')),
  document_version      text not null check (char_length(document_version) between 1 and 40),
  granted               boolean not null default true,
  partner_portfolio_id  uuid references public.partner_portfolios (id) on delete set null,
  created_at            timestamptz not null default now()
);
create index on public.consent_records (user_id, subject, created_at desc);
create index on public.consent_records (organization_id);

alter table public.consent_records enable row level security;
-- Chacun peut relire SES propres consentements ; personne ne les modifie depuis le navigateur.
create policy "consentements: les siens" on public.consent_records for select using (user_id = auth.uid());
revoke insert, update, delete on public.consent_records from anon, authenticated;

comment on table public.consent_records is
  'Preuve des acceptations (conditions d''utilisation, accès d''un partenaire) : qui, quoi, quelle version, quand. Ajout seul.';

-- -----------------------------------------------------------------------------
-- 2. LETTRE MENSUELLE : double inscription et preuve
-- -----------------------------------------------------------------------------
alter table public.newsletter_subscribers drop constraint newsletter_subscribers_status_check;
alter table public.newsletter_subscribers
  add constraint newsletter_subscribers_status_check check (status in ('pending', 'active', 'unsubscribed'));
alter table public.newsletter_subscribers alter column status set default 'pending';

alter table public.newsletter_subscribers
  add column consent_text_version  text check (char_length(consent_text_version) <= 40),
  add column consent_requested_at  timestamptz,
  add column confirmed_at          timestamptz,
  add column confirm_token_hash    text unique,
  add column confirm_expires_at    timestamptz,
  add column confirm_sent_at       timestamptz,
  add column unsubscribed_at       timestamptz;

-- Inscriptions antérieures, sans preuve de consentement : repassées « en attente ».
-- Elles ne recevront rien tant que la personne ne s'est pas réinscrite et n'a pas confirmé.
update public.newsletter_subscribers set status = 'pending' where status = 'active' and confirmed_at is null;

-- Désinscription : date gardée, lien de confirmation en cours annulé.
create or replace function public.newsletter_on_status_change()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.status = 'unsubscribed' and old.status is distinct from 'unsubscribed' then
    new.unsubscribed_at := now();
    new.confirm_token_hash := null;
    new.confirm_expires_at := null;
  end if;
  return new;
end;
$$;
create trigger newsletter_status_change
  before update of status on public.newsletter_subscribers
  for each row execute function public.newsletter_on_status_change();

-- -----------------------------------------------------------------------------
-- 3. CONTESTATIONS : canal public, examen, issue
-- -----------------------------------------------------------------------------
-- La contestation survit au retrait de l'entrée (trace de la décision).
alter table public.reputation_disputes drop constraint reputation_disputes_entry_id_fkey;
alter table public.reputation_disputes alter column entry_id drop not null;
alter table public.reputation_disputes
  add constraint reputation_disputes_entry_id_fkey foreign key (entry_id) references public.reputation_entries (id) on delete set null;

-- pending_email : demande publique, adresse pas encore confirmée
-- open          : reçue (adresse confirmée, ou membre connecté)
-- in_review     : en examen par l'équipe : l'entrée est SUSPENDUE (n'alerte plus, ne pèse plus)
-- accepted      : contestation fondée, entrée retirée
-- rejected      : entrée maintenue, décision motivée
alter table public.reputation_disputes drop constraint reputation_disputes_status_check;
alter table public.reputation_disputes
  add constraint reputation_disputes_status_check check (status in ('pending_email', 'open', 'in_review', 'accepted', 'rejected'));

alter table public.reputation_disputes
  add column channel            text not null default 'console' check (channel in ('console', 'public')),
  add column identifier_kind    text check (identifier_kind in ('email', 'domain', 'phone', 'iban', 'url')),
  add column email_token_hash   text unique,
  add column email_expires_at   timestamptz,
  add column email_verified_at  timestamptz,
  add column review_started_at  timestamptz,
  add column decided_at         timestamptz,
  add column decision_note      text check (char_length(decision_note) <= 2000);
alter table public.reputation_disputes
  add constraint reputation_disputes_email_check check (char_length(requester_email) <= 254);
create index on public.reputation_disputes (entry_id, status);
create index on public.reputation_disputes (status, created_at);

-- Consultation : une entrée « en examen » est rendue comme simple « suspect » et marquée under_review.
-- Les appelants qui testent status = 'blacklisted' (score, vérification instantanée, API) cessent
-- donc d'alerter pendant l'examen, sans autre changement de code.
drop function public.lookup_identifier(text, text);
create function public.lookup_identifier(kind text, raw text)
returns table (status text, fraud_reports int, legit_reports int, source text, category text, label text, first_seen timestamptz, last_seen timestamptz, entry_id uuid, under_review boolean)
language sql stable security definer set search_path = public
as $$
  select
    case when rv.under_review and r.status = 'blacklisted' then 'suspect' else r.status end,
    r.fraud_reports, r.legit_reports, r.source, r.category, r.label, r.first_seen, r.last_seen, r.id,
    rv.under_review
  from public.reputation_entries r
  cross join lateral (
    select exists (select 1 from public.reputation_disputes d where d.entry_id = r.id and d.status = 'in_review') as under_review
  ) rv
  where r.kind = lookup_identifier.kind and r.value_hash = public.identifier_hash(lookup_identifier.kind, raw);
$$;
revoke all on function public.lookup_identifier(text, text) from public, anon;
grant execute on function public.lookup_identifier(text, text) to authenticated, service_role;

-- Outil de l'équipe (en attendant un écran d'administration) : faire avancer une contestation.
--   select public.review_dispute('<id>', 'in_review', null);
--   select public.review_dispute('<id>', 'accepted', 'Titulaire légitime du compte, preuve reçue.');
--   select public.review_dispute('<id>', 'rejected', 'Deux signalements concordants, preuves jointes.');
-- « accepted » retire l'entrée (ses signalements partent avec elle) ; la contestation est gardée.
create or replace function public.review_dispute(dispute uuid, new_status text, note text)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  d public.reputation_disputes;
begin
  if new_status not in ('in_review', 'accepted', 'rejected') then
    raise exception 'statut invalide : %', new_status;
  end if;
  select * into d from public.reputation_disputes where id = dispute for update;
  if not found then raise exception 'contestation introuvable'; end if;
  if d.status in ('pending_email', 'accepted', 'rejected') then
    raise exception 'contestation non examinable dans l''état « % »', d.status;
  end if;
  if new_status in ('accepted', 'rejected') and coalesce(trim(note), '') = '' then
    raise exception 'une décision doit être motivée';
  end if;

  update public.reputation_disputes
     set status = new_status,
         review_started_at = coalesce(review_started_at, now()),
         decided_at = case when new_status in ('accepted', 'rejected') then now() end,
         decision_note = coalesce(note, decision_note)
   where id = dispute;

  if new_status = 'accepted' and d.entry_id is not null then
    delete from public.reputation_entries where id = d.entry_id;
  end if;
end;
$$;
revoke all on function public.review_dispute(uuid, text, text) from public, anon, authenticated;
grant execute on function public.review_dispute(uuid, text, text) to service_role;

-- -----------------------------------------------------------------------------
-- 5. SUIVI DES CONTESTATIONS PAR L'ÉQUIPE
--    Lien d'examen envoyé à l'adresse de l'équipe (jeton haché, usage jusqu'à la
--    décision), dates d'avertissement, file des demandes en retard (délai légal
--    d'un mois, RGPD art. 12(3) : alerte à 20 jours).
-- -----------------------------------------------------------------------------
alter table public.reputation_disputes
  add column if not exists review_token_hash      text unique,
  add column if not exists team_notified_at       timestamptz,
  add column if not exists requester_notified_at  timestamptz;

create or replace view public.disputes_overdue
with (security_invoker = true)
as
  select id, channel, identifier_kind, status, created_at, email_verified_at, review_started_at,
         (now() - coalesce(email_verified_at, created_at)) as waiting_for
    from public.reputation_disputes
   where status in ('open', 'in_review')
     and coalesce(email_verified_at, created_at) < now() - interval '20 days'
   order by coalesce(email_verified_at, created_at);
revoke all on public.disputes_overdue from public, anon, authenticated;
grant select on public.disputes_overdue to service_role;
comment on view public.disputes_overdue is
  'Contestations reçues ou en examen depuis plus de 20 jours : à traiter avant le délai légal d''un mois.';

-- -----------------------------------------------------------------------------
-- 6. PREUVE D'ACCEPTATION GARDÉE APRÈS LA SUPPRESSION DU COMPTE
--    (« durée du contrat, puis 5 ans ») : la ligne survit, sans lien vers le compte.
-- -----------------------------------------------------------------------------
alter table public.consent_records alter column user_id drop not null;
alter table public.consent_records drop constraint if exists consent_records_user_id_fkey;
alter table public.consent_records
  add constraint consent_records_user_id_fkey foreign key (user_id) references auth.users (id) on delete set null;
alter table public.consent_records add column if not exists account_closed_at timestamptz;

create or replace function public.consent_records_on_user_gone()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if old.user_id is not null and new.user_id is null and new.account_closed_at is null then
    new.account_closed_at := now();
  end if;
  return new;
end;
$$;
drop trigger if exists consent_records_user_gone on public.consent_records;
create trigger consent_records_user_gone
  before update of user_id on public.consent_records
  for each row execute function public.consent_records_on_user_gone();

-- -----------------------------------------------------------------------------
-- 7. DROIT D'ACCÈS ET DE PORTABILITÉ (RGPD art. 15 et 20)
--    Export de ce que Sentinelle garde sur UNE personne (compte, rattachements,
--    preuves, appareils, lettre, contestations). Serveur seulement.
--      select public.export_personal_data('<user uuid>', null);
--      select public.export_personal_data(null, 'adresse@exemple.fr');  -- non-utilisateur
-- -----------------------------------------------------------------------------
create or replace function public.export_personal_data(p_user uuid, p_email text)
returns jsonb
language plpgsql stable security definer set search_path = public
as $$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
begin
  if p_user is null and v_email = '' then
    raise exception 'indiquer un compte ou une adresse';
  end if;
  if p_user is not null and v_email = '' then
    select lower(email) into v_email from auth.users where id = p_user;
  end if;
  return jsonb_build_object(
    'generated_at', now(),
    'profile', (select to_jsonb(p) from public.profiles p where p.id = p_user),
    'memberships', coalesce((select jsonb_agg(to_jsonb(m) - 'signup_signals') from public.organization_members m
                             where m.user_id = p_user or (v_email <> '' and lower(m.email) = v_email)), '[]'::jsonb),
    'consents', coalesce((select jsonb_agg(to_jsonb(c)) from public.consent_records c where c.user_id = p_user), '[]'::jsonb),
    'devices', coalesce((select jsonb_agg(to_jsonb(d)) from public.user_devices d where d.user_id = p_user), '[]'::jsonb),
    'newsletter', coalesce((select jsonb_agg(to_jsonb(n) - 'unsubscribe_token' - 'confirm_token_hash') from public.newsletter_subscribers n
                            where v_email <> '' and lower(n.email) = v_email), '[]'::jsonb),
    'disputes', coalesce((select jsonb_agg(to_jsonb(r) - 'email_token_hash' - 'review_token_hash') from public.reputation_disputes r
                          where v_email <> '' and lower(r.requester_email) = v_email), '[]'::jsonb)
  );
end;
$$;
revoke all on function public.export_personal_data(uuid, text) from public, anon, authenticated;
grant execute on function public.export_personal_data(uuid, text) to service_role;

-- -----------------------------------------------------------------------------
-- 8. DURÉES DE CONSERVATION APPLIQUÉES (purge quotidienne).
--    Une entrée de la base de menaces en cours d'examen n'est jamais purgée.
--    Chaque ligne correspond à une durée publiée dans /confidentialite.
-- -----------------------------------------------------------------------------
create or replace function public.purge_expired_personal_data()
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  n_rate int; n_news int; n_disp int; n_codes int; n_threats int;
  n_mails int; n_inv int; n_alerts int; n_audit int; n_devices int;
  n_decided int; n_unsub int; n_consents int;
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
  -- Codes à usage unique de l'inscription : 30 jours après expiration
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
  return jsonb_build_object(
    'rate_limits', n_rate, 'newsletter_pending', n_news, 'newsletter_unsubscribed', n_unsub,
    'disputes_unconfirmed', n_disp, 'disputes_decided', n_decided, 'signup_codes', n_codes,
    'threat_entries', n_threats, 'emails', n_mails, 'investigations', n_inv, 'alerts', n_alerts,
    'audit_logs', n_audit, 'devices', n_devices, 'consents', n_consents);
end;
$$;
revoke all on function public.purge_expired_personal_data() from public, anon, authenticated;
grant execute on function public.purge_expired_personal_data() to service_role;

-- Planification chaque nuit (3 h 15, UTC) avec pg_cron s'il est disponible.
-- Sans pg_cron : appeler la fonction depuis une tâche planifiée du serveur.
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.unschedule(jobid) from cron.job where jobname = 'purge-expired-personal-data';
    perform cron.schedule('purge-expired-personal-data', '15 3 * * *', 'select public.purge_expired_personal_data()');
  end if;
exception when others then
  raise notice 'pg_cron indisponible (%), purge à planifier côté serveur', sqlerrm;
end;
$$;
