-- =============================================================================
-- 0029 — Empreintes avec clé secrète pour la base de menaces (audit sécurité du 7 décembre 2026)
--
-- Avant : value_hash = SHA-256(identifiant normalisé), sans clé. En cas de fuite de la base, un numéro de
-- téléphone se retrouve par force brute en quelques minutes.
-- Après : value_hash = HMAC-SHA-256(identifiant normalisé, clé). La clé est générée ici, dans le coffre
-- (Supabase Vault) : elle n'apparaît ni dans le dépôt ni dans les journaux, et diffère d'une base à l'autre.
-- Les inscriptions existantes (empreinte sans clé) sont converties au premier passage de l'identifiant
-- (recherche, signalement) : aucune donnée n'est perdue, aucune valeur en clair n'est nécessaire.
-- =============================================================================

create schema if not exists private;

do $$
begin
  if not exists (select 1 from vault.secrets where name = 'identifier_hash_key') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'identifier_hash_key',
      'Clé HMAC des empreintes de la base de menaces (ne jamais exporter)');
  end if;
end $$;

create or replace function private.identifier_hash_key()
returns text
language sql stable security definer set search_path = ''
as $$
  select decrypted_secret from vault.decrypted_secrets where name = 'identifier_hash_key' limit 1;
$$;
revoke all on function private.identifier_hash_key() from public, anon, authenticated;

-- Ancienne empreinte, gardée seulement pour convertir l'existant.
create or replace function private.identifier_hash_legacy(kind text, raw text)
returns text
language sql immutable set search_path = ''
as $$
  select encode(extensions.digest(public.normalize_identifier(kind, raw), 'sha256'), 'hex');
$$;
revoke all on function private.identifier_hash_legacy(text, text) from public, anon, authenticated;

create or replace function public.identifier_hash(kind text, raw text)
returns text
language plpgsql stable security definer set search_path = ''
as $$
declare k text := private.identifier_hash_key();
begin
  if k is null then
    raise exception 'Clé des empreintes absente du coffre';
  end if;
  return encode(extensions.hmac(public.normalize_identifier(kind, raw), k, 'sha256'), 'hex');
end;
$$;
revoke all on function public.identifier_hash(text, text) from public, anon, authenticated;
grant execute on function public.identifier_hash(text, text) to service_role;  -- appelée par les fonctions SECURITY DEFINER, jamais directement par le navigateur

-- Conversion paresseuse : si l'identifiant est connu sous son ancienne empreinte, on la remplace.
create or replace function private.upgrade_identifier(kind text, raw text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  new_h text := public.identifier_hash(kind, raw);
  old_h text := private.identifier_hash_legacy(kind, raw);
begin
  if not exists (select 1 from public.reputation_entries r where r.kind = upgrade_identifier.kind and r.value_hash = new_h) then
    update public.reputation_entries r set value_hash = new_h
     where r.kind = upgrade_identifier.kind and r.value_hash = old_h;
  end if;
end;
$$;
revoke all on function private.upgrade_identifier(text, text) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.lookup_identifier(kind text, raw text)
 RETURNS TABLE(status text, fraud_reports integer, legit_reports integer, source text, category text, label text, first_seen timestamp with time zone, last_seen timestamp with time zone, entry_id uuid, under_review boolean)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform private.upgrade_identifier(lookup_identifier.kind, lookup_identifier.raw);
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
$function$;

CREATE OR REPLACE FUNCTION public.report_identifier(org uuid, kind text, raw text, verdict text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
#variable_conflict use_column
declare
  e public.reputation_entries;
begin
  perform private.upgrade_identifier(report_identifier.kind, report_identifier.raw);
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
$function$;

CREATE OR REPLACE FUNCTION public.report_identifier_system(org uuid, kind text, raw text, verdict text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
#variable_conflict use_column
declare
  e public.reputation_entries;
begin
  perform private.upgrade_identifier(report_identifier_system.kind, report_identifier_system.raw);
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
$function$;

-- Les fonctions ci-dessus sont reprises à l'identique, avec la conversion paresseuse en tête.
