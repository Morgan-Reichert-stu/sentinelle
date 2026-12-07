-- =============================================================================
-- 0027 — Verrouillage des données de confiance (audit sécurité du 7 décembre 2026)
--
-- Le navigateur détient la clé publique et le JWT : il peut appeler /rest/v1 directement.
-- Tout contrôle fait dans une action serveur doit donc être répété ici (RLS, privilèges de colonnes).
--
--  1. Colonnes de confiance écrites par le serveur seulement : organizations (niveau, kind, partner_*,
--     siren…), org_channels, organization_members, api_keys, bank_accounts.
--  2. Écritures forgées entre entreprises ou falsifiables : verification_requests, audit_logs, events,
--     org_notifications, alerts, alert_recipients, domain_watch, contacts.is_verified, invoice_lines.
--  3. Double authentification exigée par la base (aal2) pour qui a activé le TOTP.
--  4. Création d'entreprise limitée, base de menaces : rôles habilités et entreprises vérifiées seulement.
--  5. Présence et validations en temps réel : canaux privés réservés aux membres / à la personne.
--  6. Grants par défaut resserrés (anon), index de clés étrangères utiles à la RLS.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 0. Schéma privé (non exposé par l'API) et contrôle aal2
-- -----------------------------------------------------------------------------
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated, service_role;

-- Vrai si la session est en aal2, ou si l'utilisateur n'a aucun facteur TOTP vérifié.
create or replace function private.mfa_satisfied()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
      or auth.uid() is null
      or not exists (
        select 1 from auth.mfa_factors f
        where f.user_id = auth.uid() and f.status = 'verified'
      );
$$;
revoke all on function private.mfa_satisfied() from public, anon;
grant execute on function private.mfa_satisfied() to authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 1. organizations : seules les colonnes « éditoriales » restent modifiables par un client
-- -----------------------------------------------------------------------------
revoke update on public.organizations from anon, authenticated;
grant update (description, website, payment_terms, security_policy, alert_threshold) on public.organizations to authenticated;
drop policy if exists "org: modification admin" on public.organizations;
create policy "org: modification admin" on public.organizations
  for update to authenticated
  using (public.has_org_role(id, array['owner', 'admin']::public.member_role[]))
  with check (public.has_org_role(id, array['owner', 'admin']::public.member_role[]));

-- org_channels : déclaration, preuve et révocation par le serveur uniquement
drop policy if exists "canaux: gestion admin" on public.org_channels;
revoke insert, update, delete, truncate on public.org_channels from anon, authenticated;

-- organization_members : le serveur applique la hiérarchie (rôle, responsable, dirigeant toujours actif)
drop policy if exists "membres: gestion admin" on public.organization_members;
revoke insert, update, delete, truncate on public.organization_members from anon, authenticated;

-- api_keys : création et révocation par le serveur (après double authentification et validation téléphone) ;
-- l'empreinte de la clé n'est jamais lisible par un client
drop policy if exists "clés: gestion admin" on public.api_keys;
revoke insert, update, delete, truncate on public.api_keys from anon, authenticated;
revoke select on public.api_keys from anon, authenticated;
grant select (id, organization_id, name, prefix, scopes, created_by, last_used_at, revoked_at, created_at) on public.api_keys to authenticated;

-- bank_accounts : déclaration d'un IBAN par le serveur (identité vérifiée + validation téléphone)
drop policy if exists "écriture finance" on public.bank_accounts;
drop policy if exists "modification finance" on public.bank_accounts;
revoke insert, update, truncate on public.bank_accounts from anon, authenticated;

-- -----------------------------------------------------------------------------
-- 2. Écritures forgées ou falsifiables
-- -----------------------------------------------------------------------------
-- Demandes de confirmation : cible, question et contexte calculés par le serveur
drop policy if exists "vérifications: demande" on public.verification_requests;
revoke insert, update, delete, truncate on public.verification_requests from anon, authenticated;

-- Journal d'audit et bus d'événements : écriture serveur seulement (valeur de preuve, pipeline IA)
drop policy if exists "audit: écriture" on public.audit_logs;
drop policy if exists "events: publication" on public.events;
revoke insert, update, delete, truncate on public.audit_logs, public.events from anon, authenticated;

-- Notifications : on peut seulement les marquer lues (jamais réécrire le lien ou le texte)
revoke update on public.org_notifications from anon, authenticated;
grant update (is_read) on public.org_notifications to authenticated;

-- Alertes : un client ne change que le statut de résolution (pas le niveau, le montant, la catégorie)
revoke update on public.alerts from anon, authenticated;
grant update (status, resolved_by, resolved_at, resolution_note) on public.alerts to authenticated;
alter policy "alertes: résolution" on public.alerts
  with check (public.has_org_role(organization_id, array['owner', 'admin', 'manager', 'accountant', 'employee']::public.member_role[]));

-- Destinataires : chacun marque seulement « lu »
revoke update on public.alert_recipients from anon, authenticated;
grant update (read_at) on public.alert_recipients to authenticated;

-- Domaines sosies : traitement seulement
revoke update on public.domain_watch from anon, authenticated;
grant update (status, clients_warned, resolved_by, resolved_at) on public.domain_watch to authenticated;

-- Contacts : « numéro de confiance » (is_verified) posé par le serveur uniquement
do $$
declare cols text;
begin
  select string_agg(quote_ident(column_name), ', ' order by ordinal_position) into cols
  from information_schema.columns
  where table_schema = 'public' and table_name = 'contacts' and column_name not in ('id', 'is_verified', 'created_at');
  execute 'revoke insert, update on public.contacts from anon, authenticated';
  execute format('grant insert (%s), update (%s) on public.contacts to authenticated', cols, cols);
end $$;

-- Lignes de facture : lecture pour les membres ; écriture rôles finance, facture en brouillon seulement
drop policy if exists "lignes: via facture" on public.invoice_lines;
create policy "lignes: lecture" on public.invoice_lines for select to authenticated
  using (exists (select 1 from public.invoices i where i.id = invoice_id and public.is_org_member(i.organization_id)));
create policy "lignes: ajout brouillon" on public.invoice_lines for insert to authenticated
  with check (exists (select 1 from public.invoices i where i.id = invoice_id and i.status = 'draft'
    and public.has_org_role(i.organization_id, array['owner', 'admin', 'manager', 'accountant']::public.member_role[])));
create policy "lignes: modification brouillon" on public.invoice_lines for update to authenticated
  using (exists (select 1 from public.invoices i where i.id = invoice_id and i.status = 'draft'
    and public.has_org_role(i.organization_id, array['owner', 'admin', 'manager', 'accountant']::public.member_role[])))
  with check (exists (select 1 from public.invoices i where i.id = invoice_id and i.status = 'draft'
    and public.has_org_role(i.organization_id, array['owner', 'admin', 'manager', 'accountant']::public.member_role[])));
create policy "lignes: suppression brouillon" on public.invoice_lines for delete to authenticated
  using (exists (select 1 from public.invoices i where i.id = invoice_id and i.status = 'draft'
    and public.has_org_role(i.organization_id, array['owner', 'admin', 'manager', 'accountant']::public.member_role[])));

-- Numérotation des factures : rôles finance seulement (pas de trous créés par un lecteur)
create or replace function public.next_invoice_number(org uuid)
returns text
language plpgsql security definer set search_path = public
as $$
declare
  y int := extract(year from now());
  n int;
begin
  if auth.uid() is not null and not public.has_org_role(org, array['owner', 'admin', 'manager', 'accountant']::public.member_role[]) then
    raise exception 'Accès refusé';
  end if;
  if not private.mfa_satisfied() then
    raise exception 'Double authentification requise';
  end if;
  insert into public.invoice_sequences (organization_id, year, last_number)
  values (org, y, 1)
  on conflict (organization_id, year)
  do update set last_number = invoice_sequences.last_number + 1
  returning last_number into n;
  return format('F-%s-%s', y, lpad(n::text, 5, '0'));
end;
$$;
revoke all on function public.next_invoice_number(uuid) from public, anon;
grant execute on function public.next_invoice_number(uuid) to authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 3. Création d'entreprise : une seule par personne via ce chemin, 3 au plus au total
-- -----------------------------------------------------------------------------
create or replace function public.create_organization(org_name text, owner_name text)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  new_org uuid;
  user_email text;
begin
  if auth.uid() is null then
    raise exception 'Non authentifié';
  end if;
  if exists (select 1 from public.organization_members where user_id = auth.uid() and is_active) then
    raise exception 'Vous faites déjà partie d''un espace entreprise';
  end if;
  if (select count(*) from public.organization_members where user_id = auth.uid() and role = 'owner') >= 3 then
    raise exception 'Nombre maximal d''espaces atteint : contactez le support';
  end if;
  if char_length(coalesce(org_name, '')) not between 2 and 200 or char_length(coalesce(owner_name, '')) not between 2 and 120 then
    raise exception 'Nom invalide';
  end if;
  select email into user_email from auth.users where id = auth.uid();

  insert into public.organizations (name, email_domains)
  values (org_name, array[split_part(user_email, '@', 2)])
  returning id into new_org;

  insert into public.organization_members (organization_id, user_id, full_name, email, role, approval_limit)
  values (new_org, auth.uid(), owner_name, user_email, 'owner', 1000000);

  insert into public.audit_logs (organization_id, actor_user_id, action, entity_type, entity_id)
  values (new_org, auth.uid(), 'organization.created', 'organization', new_org);

  return new_org;
end;
$$;
revoke all on function public.create_organization(text, text) from public, anon;
grant execute on function public.create_organization(text, text) to authenticated;

-- Déclencheur d'inscription : tolère un profil déjà présent
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end;
$$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- 4. Base de menaces : signalement par les rôles habilités ; seules comptent les entreprises
--    identifiées (niveau 1 et plus) — créer des entreprises vides ne donne aucune voix.
-- -----------------------------------------------------------------------------
create or replace function public.report_identifier(org uuid, kind text, raw text, verdict text)
returns void
language plpgsql security definer set search_path = public
as $$
#variable_conflict use_column
declare
  e public.reputation_entries;
begin
  if not public.has_org_role(org, array['owner', 'admin', 'manager', 'accountant', 'employee']::public.member_role[]) then
    raise exception 'Accès refusé';
  end if;
  if not private.mfa_satisfied() then
    raise exception 'Double authentification requise';
  end if;
  if verdict not in ('fraud', 'legit') then
    raise exception 'Verdict invalide';
  end if;

  insert into public.reputation_entries (kind, value_hash)
  values (kind, public.identifier_hash(kind, raw))
  on conflict on constraint reputation_entries_kind_value_hash_key do update set last_seen = now()
  returning * into e;

  insert into public.reputation_reports (entry_id, organization_id, verdict)
  values (e.id, org, verdict)
  on conflict (entry_id, organization_id) do update set verdict = excluded.verdict, created_at = now();

  update public.reputation_entries r set
    fraud_reports = (select count(*) from public.reputation_reports rr join public.organizations o on o.id = rr.organization_id
                     where rr.entry_id = e.id and rr.verdict = 'fraud' and o.certification_level >= 1),
    legit_reports = (select count(*) from public.reputation_reports rr join public.organizations o on o.id = rr.organization_id
                     where rr.entry_id = e.id and rr.verdict = 'legit' and o.certification_level >= 1)
  where r.id = e.id;

  update public.reputation_entries r set status = case
      when r.source in ('seed', 'threat_feed') and r.status = 'blacklisted' then 'blacklisted'
      when r.fraud_reports >= 2 and r.fraud_reports > r.legit_reports then 'blacklisted'
      when r.legit_reports >= 3 and r.fraud_reports = 0 then 'greenlisted'
      else 'suspect'
    end
  where r.id = e.id;
end;
$$;
revoke all on function public.report_identifier(uuid, text, text, text) from public, anon;
grant execute on function public.report_identifier(uuid, text, text, text) to authenticated;

create or replace function public.report_identifier_system(org uuid, kind text, raw text, verdict text)
returns void
language plpgsql security definer set search_path = public
as $$
#variable_conflict use_column
declare
  e public.reputation_entries;
begin
  insert into public.reputation_entries (kind, value_hash)
  values (kind, public.identifier_hash(kind, raw))
  on conflict on constraint reputation_entries_kind_value_hash_key do update set last_seen = now()
  returning * into e;

  insert into public.reputation_reports (entry_id, organization_id, verdict)
  values (e.id, org, verdict)
  on conflict (entry_id, organization_id) do update set verdict = excluded.verdict, created_at = now();

  update public.reputation_entries r set
    fraud_reports = (select count(*) from public.reputation_reports rr join public.organizations o on o.id = rr.organization_id
                     where rr.entry_id = e.id and rr.verdict = 'fraud' and o.certification_level >= 1),
    legit_reports = (select count(*) from public.reputation_reports rr join public.organizations o on o.id = rr.organization_id
                     where rr.entry_id = e.id and rr.verdict = 'legit' and o.certification_level >= 1)
  where r.id = e.id;

  update public.reputation_entries r set status = case
      when r.source in ('seed', 'threat_feed') and r.status = 'blacklisted' then 'blacklisted'
      when r.fraud_reports >= 2 and r.fraud_reports > r.legit_reports then 'blacklisted'
      when r.legit_reports >= 3 and r.fraud_reports = 0 then 'greenlisted'
      else 'suspect'
    end
  where r.id = e.id;
end;
$$;
revoke all on function public.report_identifier_system(uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.report_identifier_system(uuid, text, text, text) to service_role;

-- Consultation : aal2 si activée, et pas d'interrogation en masse (oracle sur les téléphones, mails…)
-- (même résultat que 0026, entrée « en examen » rendue comme « suspect » ; contrôles ajoutés en tête)
create or replace function public.lookup_identifier(kind text, raw text)
returns table (status text, fraud_reports int, legit_reports int, source text, category text, label text,
               first_seen timestamptz, last_seen timestamptz, entry_id uuid, under_review boolean)
language plpgsql volatile security definer set search_path = public
as $$
begin
  if auth.uid() is not null then
    if not private.mfa_satisfied() then
      raise exception 'Double authentification requise';
    end if;
    if public.hit_rate_limit('lookupIdentifier:' || auth.uid()::text, 600, 300) then
      raise exception 'Trop de recherches : patientez quelques minutes';
    end if;
  end if;
  return query
    select
      case when rv.under_review and r.status = 'blacklisted' then 'suspect' else r.status end,
      r.fraud_reports, r.legit_reports, r.source, r.category, r.label, r.first_seen, r.last_seen, r.id,
      rv.under_review
    from public.reputation_entries r
    cross join lateral (
      select exists (select 1 from public.reputation_disputes d where d.entry_id = r.id and d.status = 'in_review') as under_review
    ) rv
    where r.kind = lookup_identifier.kind and r.value_hash = public.identifier_hash(lookup_identifier.kind, raw);
end;
$$;
revoke all on function public.lookup_identifier(text, text) from public, anon;
grant execute on function public.lookup_identifier(text, text) to authenticated, service_role;

create or replace function public.threat_stats()
returns table (kind text, status text, n bigint)
language plpgsql stable security definer set search_path = public
as $$
begin
  if not private.mfa_satisfied() then
    raise exception 'Double authentification requise';
  end if;
  return query select r.kind, r.status, count(*) from public.reputation_entries r group by r.kind, r.status;
end;
$$;
revoke all on function public.threat_stats() from public, anon;
grant execute on function public.threat_stats() to authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 5. Validation sur le téléphone : appareil qui demande (le téléphone qui valide doit être un autre)
-- -----------------------------------------------------------------------------
alter table public.action_approvals add column if not exists requester_device_hash text;

-- -----------------------------------------------------------------------------
-- 6. Double authentification exigée par la base : politique RESTRICTIVE (combinée en ET)
--    sur chaque table qui a des politiques. Exclues : profils et appareils (lus pendant l'écran 2FA),
--    annuaire public.
-- -----------------------------------------------------------------------------
do $$
declare t text;
begin
  for t in
    select distinct p.tablename from pg_policies p
    where p.schemaname = 'public'
      and p.tablename not in ('profiles', 'user_devices', 'directory_companies')
  loop
    execute format('drop policy if exists "2fa: aal2 exigé si activée" on public.%I', t);
    execute format(
      'create policy "2fa: aal2 exigé si activée" on public.%I as restrictive for all to authenticated
         using ((select private.mfa_satisfied())) with check ((select private.mfa_satisfied()))', t);
  end loop;
end $$;

-- -----------------------------------------------------------------------------
-- 7. Temps réel : canaux privés
--    presence:org:<uuid>   → membres actifs de l'entreprise (présence)
--    approvals:user:<uuid> → la personne elle-même (signaux de validation)
--    Le client doit ouvrir le canal avec { private: true } ; « Allow public access » est à
--    désactiver dans les réglages Realtime du projet en ligne.
-- -----------------------------------------------------------------------------
drop policy if exists "présence: membres de l'entreprise" on realtime.messages;
create policy "présence: membres de l'entreprise" on realtime.messages
  for select to authenticated
  using (
    realtime.messages.extension = 'presence'
    and (select realtime.topic()) like 'presence:org:%'
    and split_part((select realtime.topic()), ':', 3) in (
      select m.organization_id::text from public.organization_members m
      where m.user_id = (select auth.uid()) and m.is_active)
    and (select private.mfa_satisfied())
  );
drop policy if exists "présence: annoncer" on realtime.messages;
create policy "présence: annoncer" on realtime.messages
  for insert to authenticated
  with check (
    realtime.messages.extension = 'presence'
    and (select realtime.topic()) like 'presence:org:%'
    and split_part((select realtime.topic()), ':', 3) in (
      select m.organization_id::text from public.organization_members m
      where m.user_id = (select auth.uid()) and m.is_active)
    and (select private.mfa_satisfied())
  );
drop policy if exists "validations: soi-même (lecture)" on realtime.messages;
create policy "validations: soi-même (lecture)" on realtime.messages
  for select to authenticated
  using (realtime.messages.extension = 'broadcast' and (select realtime.topic()) = 'approvals:user:' || (select auth.uid())::text);
drop policy if exists "validations: soi-même (envoi)" on realtime.messages;
create policy "validations: soi-même (envoi)" on realtime.messages
  for insert to authenticated
  with check (realtime.messages.extension = 'broadcast' and (select realtime.topic()) = 'approvals:user:' || (select auth.uid())::text);

-- -----------------------------------------------------------------------------
-- 8. Grants par défaut : anon n'a rien à faire sur les tables (seul l'annuaire public reste lisible) ;
--    authenticated perd TRUNCATE / REFERENCES / TRIGGER.
-- -----------------------------------------------------------------------------
revoke all on all tables in schema public from anon;
grant select on public.directory_companies to anon;
revoke truncate, references, trigger on all tables in schema public from authenticated;
alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke truncate, references, trigger on tables from authenticated;

-- -----------------------------------------------------------------------------
-- 9. Index des clés étrangères utilisées par la RLS, les cascades et les jointures
-- -----------------------------------------------------------------------------
create index if not exists invoice_lines_invoice_id_idx on public.invoice_lines (invoice_id);
create index if not exists alerts_investigation_id_idx on public.alerts (investigation_id);
create index if not exists investigation_steps_organization_id_idx on public.investigation_steps (organization_id);
create index if not exists alert_recipients_organization_id_idx on public.alert_recipients (organization_id);
create index if not exists api_keys_organization_id_idx on public.api_keys (organization_id);
create index if not exists certified_changes_org_created_idx on public.certified_changes (organization_id, created_at desc);
create index if not exists reputation_reports_organization_id_idx on public.reputation_reports (organization_id);
create index if not exists reputation_disputes_entry_id_idx on public.reputation_disputes (entry_id);
create index if not exists invoices_counterparty_id_idx on public.invoices (counterparty_id);
create index if not exists payments_invoice_id_idx on public.payments (invoice_id);
create index if not exists emails_counterparty_id_idx on public.emails (counterparty_id);
create index if not exists investigations_event_id_idx on public.investigations (event_id);
create index if not exists org_relationships_supplier_org_id_idx on public.org_relationships (supplier_org_id);
create index if not exists rule_suggestions_training_id_idx on public.rule_suggestions (training_id);
create index if not exists training_completions_member_id_idx on public.training_completions (member_id);
create index if not exists device_links_user_id_idx on public.device_links (user_id);
create index if not exists action_approvals_organization_id_idx on public.action_approvals (organization_id);
create index if not exists rate_limits_window_start_idx on public.rate_limits (window_start);
