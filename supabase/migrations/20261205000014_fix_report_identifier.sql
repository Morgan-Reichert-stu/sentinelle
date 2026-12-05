-- =============================================================================
-- 0014 — Correctif : « column reference "kind" is ambiguous » dans les fonctions de
--   signalement (le paramètre « kind » portait le nom de la colonne). Tous les
--   signalements à la base de menaces échouaient.
-- =============================================================================
create or replace function public.report_identifier(org uuid, kind text, raw text, verdict text)
returns void
language plpgsql security definer set search_path = public
as $$
#variable_conflict use_column
declare
  e public.reputation_entries;
begin
  if not public.is_org_member(org) then
    raise exception 'Accès refusé';
  end if;

  insert into public.reputation_entries (kind, value_hash)
  values (kind, public.identifier_hash(kind, raw))
  on conflict on constraint reputation_entries_kind_value_hash_key do update set last_seen = now()
  returning * into e;

  insert into public.reputation_reports (entry_id, organization_id, verdict)
  values (e.id, org, verdict)
  on conflict (entry_id, organization_id) do update set verdict = excluded.verdict, created_at = now();

  update public.reputation_entries r set
    fraud_reports = (select count(*) from public.reputation_reports where entry_id = e.id and verdict = 'fraud'),
    legit_reports = (select count(*) from public.reputation_reports where entry_id = e.id and verdict = 'legit')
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
    fraud_reports = (select count(*) from public.reputation_reports where entry_id = e.id and verdict = 'fraud'),
    legit_reports = (select count(*) from public.reputation_reports where entry_id = e.id and verdict = 'legit')
  where r.id = e.id;

  update public.reputation_entries r set status = case
      when r.fraud_reports >= 2 and r.fraud_reports > r.legit_reports then 'blacklisted'
      when r.legit_reports >= 3 and r.fraud_reports = 0 then 'greenlisted'
      else 'suspect'
    end
  where r.id = e.id;
end;
$$;
