-- =============================================================================
-- 0028 — Verrouillage des données de confiance, 2e passe (contre-audit du 7 décembre 2026)
--
--  1. Contacts : changer le téléphone ou le mail d'un contact « de confiance » lui retire ce statut (+ journal).
--  2. Tiers : statut URSSAF et statut de confiance écrits par le serveur seulement.
--  3. Membres : indices d'inscription et délégation (signup_signals, mandate_*) illisibles par les collègues.
--  4. Base de menaces : plus d'appel direct à report_identifier (limite de signalements contournable).
--  5. Demandes de confirmation : l'IBAN et ses 4 derniers caractères sortent de `context` (lisible par la cible).
--  6. Relations entre entreprises : statut « en attente » (invitation acceptée sans SIREN, à confirmer).
--  7. Lien personne ⇄ entreprise : valeur « registry_claim » (nom trouvé au registre = simple déclaration).
--  8. Compte supprimé : ses fiches membres sont anonymisées.
--  9. Purge planifiée (pg_cron) des données techniques et anciennes.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Contacts : un numéro « de confiance » remplacé n'est plus de confiance
-- -----------------------------------------------------------------------------
create or replace function private.contacts_reset_trust()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if old.is_verified and (new.phone is distinct from old.phone or new.email is distinct from old.email) then
    new.is_verified := false;
    insert into public.audit_logs (organization_id, actor_user_id, actor_kind, action, entity_type, entity_id, metadata)
    values (new.organization_id, auth.uid(), case when auth.uid() is null then 'system' else 'user' end,
            'contact.trust_reset', 'contact', new.id,
            jsonb_build_object('phone_changed', new.phone is distinct from old.phone, 'email_changed', new.email is distinct from old.email));
  end if;
  return new;
end;
$$;
revoke all on function private.contacts_reset_trust() from public, anon, authenticated;
drop trigger if exists contacts_reset_trust on public.contacts;
create trigger contacts_reset_trust before update of phone, email on public.contacts
  for each row execute function private.contacts_reset_trust();

-- -----------------------------------------------------------------------------
-- 2. Tiers : statut URSSAF (vérifié par le serveur) et statut de confiance
-- -----------------------------------------------------------------------------
do $$
declare cols text;
begin
  select string_agg(quote_ident(column_name), ', ' order by ordinal_position) into cols
  from information_schema.columns
  where table_schema = 'public' and table_name = 'counterparties'
    and column_name not in ('id', 'created_at', 'trust_status', 'urssaf_status', 'urssaf_checked_at', 'urssaf_valid_until');
  execute 'revoke insert, update on public.counterparties from anon, authenticated';
  execute format('grant update (%s) on public.counterparties to authenticated', cols);
  execute format('grant insert (id, %s) on public.counterparties to authenticated', cols);
end $$;

-- -----------------------------------------------------------------------------
-- 3. Membres : indices d'inscription et délégation lus par le serveur seulement
--    (écran « Vérifier mon compte » : lecture par le client système, pour la personne elle-même)
-- -----------------------------------------------------------------------------
do $$
declare cols text;
begin
  select string_agg(quote_ident(column_name), ', ' order by ordinal_position) into cols
  from information_schema.columns
  where table_schema = 'public' and table_name = 'organization_members'
    and column_name not in ('signup_signals', 'mandate_name', 'mandate_email');
  execute 'revoke select on public.organization_members from anon, authenticated';
  execute format('grant select (%s) on public.organization_members to authenticated', cols);
end $$;

-- -----------------------------------------------------------------------------
-- 4. Base de menaces : signalement par le serveur (rôle et limite vérifiés avant l'appel)
-- -----------------------------------------------------------------------------
revoke execute on function public.report_identifier(uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.report_identifier(uuid, text, text, text) to service_role;

-- -----------------------------------------------------------------------------
-- 5. Demandes de confirmation : IBAN et 4 derniers caractères hors de `context`
-- -----------------------------------------------------------------------------
create table if not exists public.verification_secrets (
  request_id  uuid primary key references public.verification_requests (id) on delete cascade,
  iban        text,
  iban_last4  text,
  created_at  timestamptz not null default now()
);
alter table public.verification_secrets enable row level security;
-- Aucune politique : serveur uniquement.
revoke all on public.verification_secrets from anon, authenticated;

insert into public.verification_secrets (request_id, iban, iban_last4)
select id, nullif(context ->> 'iban', ''), upper(nullif(context ->> 'iban_last4', ''))
from public.verification_requests
where context ? 'iban_last4' and coalesce(context ->> 'iban_last4', '') !~ '•'
on conflict (request_id) do nothing;

update public.verification_requests
set context = (context - 'iban') || jsonb_build_object('iban_check', true, 'iban_last4', '••••')
where context ? 'iban_last4' and coalesce(context ->> 'iban_last4', '') !~ '•';

update public.verification_requests
set context = context - 'iban'
where context ? 'iban';

-- -----------------------------------------------------------------------------
-- 6. Relations : « en attente » tant que l'invitant n'a pas confirmé l'entreprise qui a rejoint
-- -----------------------------------------------------------------------------
alter table public.org_relationships drop constraint if exists org_relationships_status_check;
alter table public.org_relationships add constraint org_relationships_status_check
  check (status in ('active', 'pending', 'removed'));

-- -----------------------------------------------------------------------------
-- 7. Lien personne ⇄ entreprise : déclaration registre distincte d'une preuve
-- -----------------------------------------------------------------------------
alter table public.organization_members drop constraint if exists organization_members_org_link_method_check;
alter table public.organization_members add constraint organization_members_org_link_method_check
  check (org_link_method in ('registry', 'registry_claim', 'delegation', 'mail'));

-- -----------------------------------------------------------------------------
-- 8. Compte supprimé (auth.users → user_id passe à null) : fiche membre anonymisée et désactivée
-- -----------------------------------------------------------------------------
create or replace function private.members_anonymize_on_account_delete()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if old.user_id is not null and new.user_id is null then
    new.full_name := 'Ancien membre';
    new.email := 'membre-supprime-' || new.id::text || '@invalid';
    new.phone := null;
    new.job_title := null;
    new.signup_signals := null;
    new.mandate_name := null;
    new.mandate_email := null;
    new.is_active := false;
  end if;
  return new;
end;
$$;
revoke all on function private.members_anonymize_on_account_delete() from public, anon, authenticated;
drop trigger if exists members_anonymize_on_account_delete on public.organization_members;
create trigger members_anonymize_on_account_delete before update of user_id on public.organization_members
  for each row execute function private.members_anonymize_on_account_delete();

-- -----------------------------------------------------------------------------
-- 9. Purge planifiée (chaque nuit à 3 h 30, UTC), en complément de purge_expired_personal_data (0026 :
--    limites d'usage, lettre, contestations, codes d'inscription, base de menaces).
--    Ici : validations sur téléphone, liens d'appareil, événements traités et mails de plus d'un an
--    (durées métier à valider par l'équipe / DPO).
-- -----------------------------------------------------------------------------
create or replace function private.purge_expired()
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  delete from public.action_approvals where expires_at < now() - interval '30 days';
  delete from public.device_links where expires_at < now() - interval '7 days';
  delete from public.events where created_at < now() - interval '365 days' and status not in ('pending', 'processing');
  delete from public.emails where received_at < now() - interval '365 days';
end;
$$;
revoke all on function private.purge_expired() from public, anon, authenticated;
grant execute on function private.purge_expired() to service_role;

do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.unschedule(jobid) from cron.job where jobname = 'sentinelle-purge-expired';
    perform cron.schedule('sentinelle-purge-expired', '30 3 * * *', 'select private.purge_expired()');
  end if;
exception when others then
  raise notice 'pg_cron indisponible (%), purge à planifier côté serveur : select private.purge_expired()', sqlerrm;
end $$;
