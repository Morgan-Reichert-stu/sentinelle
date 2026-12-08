-- =============================================================================
-- 0037 — Réseau (opérations), conformité et revue des accès de l'équipe Sentinelle
--
-- org_level_history     : chaque changement de niveau de certification (trigger sur organizations).
-- organizations         : public_locked / public_locked_reason (fiche publique /v/<slug> verrouillée pendant
--                         une contestation : message neutre « fiche en cours de vérification »).
-- org_merges            : trace des fusions de doublons (fonction staff_merge_organizations, transactionnelle).
-- org_transfers         : transferts de propriété d'un espace (fonction staff_transfer_organization).
-- privacy_requests      : demandes RGPD (accès, effacement, rectification, opposition), échéance d'un mois.
-- legal_exports         : exports légaux des journaux (motif, périmètre, nombre de lignes, empreinte SHA-256).
-- staff_access_reviews  : revue trimestrielle des accès de l'équipe.
-- staff_members         : allowed_ip_prefixes (vide = pas de restriction) et expires_at (accès d'urgence).
--
-- Toutes ces tables sont réservées au serveur (comme 0031) : RLS activée, aucune règle d'accès, aucun droit
-- pour anon / authenticated. Le serveur passe par le client admin APRÈS requireStaff() / runStaffAction().
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Historique des niveaux de certification
-- -----------------------------------------------------------------------------
create table if not exists public.org_level_history (
  id               bigint generated always as identity primary key,
  organization_id  uuid not null references public.organizations (id) on delete cascade,
  from_level       int check (from_level between 0 and 4),
  to_level         int not null check (to_level between 0 and 4),
  reason           text check (char_length(reason) <= 500),
  changed_by       uuid,                                   -- utilisateur ou membre de l'équipe (pas de FK : historique)
  changed_by_kind  text not null default 'system' check (changed_by_kind in ('user', 'staff', 'system')),
  changed_at       timestamptz not null default now()
);
create index if not exists org_level_history_org_at on public.org_level_history (organization_id, changed_at desc);
create index if not exists org_level_history_at on public.org_level_history (changed_at desc);

-- Qui a changé le niveau : un membre de l'équipe (variable de transaction posée par les fonctions de la console),
-- sinon l'utilisateur connecté (auth.uid()), sinon le système (recalcul côté serveur).
create or replace function private.log_org_level_change()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_staff uuid := nullif(current_setting('sentinelle.staff_user', true), '')::uuid;
  v_user uuid := auth.uid();
  v_reason text := nullif(current_setting('sentinelle.level_reason', true), '');
begin
  if tg_op = 'INSERT' then
    if new.certification_level = 0 then return new; end if;
  elsif new.certification_level is not distinct from old.certification_level then
    return new;
  end if;
  insert into public.org_level_history (organization_id, from_level, to_level, reason, changed_by, changed_by_kind)
  values (
    new.id,
    case when tg_op = 'INSERT' then null else old.certification_level end,
    new.certification_level,
    left(v_reason, 500),
    coalesce(v_staff, v_user),
    case when v_staff is not null then 'staff' when v_user is not null then 'user' else 'system' end
  );
  return new;
end;
$$;
revoke all on function private.log_org_level_change() from public, anon, authenticated;

drop trigger if exists organizations_level_history on public.organizations;
create trigger organizations_level_history
  after insert or update of certification_level on public.organizations
  for each row execute function private.log_org_level_change();

-- -----------------------------------------------------------------------------
-- 2. Verrou de la fiche publique (contestation en cours)
-- -----------------------------------------------------------------------------
alter table public.organizations add column if not exists public_locked boolean not null default false;
alter table public.organizations add column if not exists public_locked_reason text;
alter table public.organizations add column if not exists public_locked_at timestamptz;
do $$ begin
  alter table public.organizations add constraint organizations_public_locked_reason_check check (char_length(public_locked_reason) <= 500);
exception when duplicate_object then null; end $$;

-- -----------------------------------------------------------------------------
-- 3. Fusions et transferts (traces ; pas de clé étrangère : la fiche absorbée disparaît)
-- -----------------------------------------------------------------------------
create table if not exists public.org_merges (
  id         uuid primary key default gen_random_uuid(),
  kept_id    uuid not null,
  merged_id  uuid not null,
  by         uuid,
  at         timestamptz not null default now(),
  reason     text check (char_length(reason) <= 1000),
  summary    jsonb not null default '{}'::jsonb
);
create index if not exists org_merges_kept on public.org_merges (kept_id, at desc);
create index if not exists org_merges_merged on public.org_merges (merged_id);

create table if not exists public.org_transfers (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid not null,
  from_user        uuid,
  to_user          uuid not null,
  by               uuid,
  at               timestamptz not null default now(),
  reason           text not null check (char_length(reason) between 5 and 1000)
);
create index if not exists org_transfers_org on public.org_transfers (organization_id, at desc);

-- -----------------------------------------------------------------------------
-- 4. Demandes RGPD (délai légal : un mois à compter de la réception, art. 12.3)
-- -----------------------------------------------------------------------------
create table if not exists public.privacy_requests (
  id               uuid primary key default gen_random_uuid(),
  kind             text not null check (kind in ('access', 'erasure', 'rectification', 'opposition')),
  requester_email  text not null check (char_length(requester_email) between 3 and 320),
  organization_id  uuid references public.organizations (id) on delete set null,
  user_id          uuid references auth.users (id) on delete set null,
  received_at      timestamptz not null default now(),
  due_at           timestamptz not null,
  status           text not null default 'received' check (status in ('received', 'in_progress', 'done', 'rejected')),
  handled_by       uuid references auth.users (id) on delete set null,
  note             text check (char_length(note) <= 2000),
  closed_at        timestamptz,
  created_by       uuid references auth.users (id) on delete set null,
  created_at       timestamptz not null default now()
);
create index if not exists privacy_requests_open on public.privacy_requests (due_at) where status in ('received', 'in_progress');
create index if not exists privacy_requests_received on public.privacy_requests (received_at desc);

create or replace function private.privacy_request_due()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.due_at := new.received_at + interval '1 month';
  elsif new.received_at is distinct from old.received_at then
    new.due_at := new.received_at + interval '1 month';
  end if;
  if new.status in ('done', 'rejected') and new.closed_at is null then
    new.closed_at := now();
  elsif new.status in ('received', 'in_progress') then
    new.closed_at := null;
  end if;
  return new;
end;
$$;
revoke all on function private.privacy_request_due() from public, anon, authenticated;
drop trigger if exists privacy_requests_due on public.privacy_requests;
create trigger privacy_requests_due before insert or update on public.privacy_requests
  for each row execute function private.privacy_request_due();

-- -----------------------------------------------------------------------------
-- 5. Exports légaux (ajout seul)
-- -----------------------------------------------------------------------------
create table if not exists public.legal_exports (
  id            uuid primary key default gen_random_uuid(),
  requested_by  uuid references auth.users (id) on delete set null,
  reason        text not null check (char_length(reason) between 5 and 1000),
  scope         jsonb not null default '{}'::jsonb,
  created_at    timestamptz not null default now(),
  row_count     int not null default 0,
  file_sha256   text check (file_sha256 ~ '^[0-9a-f]{64}$')
);
create index if not exists legal_exports_at on public.legal_exports (created_at desc);

create or replace function private.legal_exports_append_only()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  raise exception 'legal_exports est en ajout seul (% interdit)', tg_op;
end;
$$;
revoke all on function private.legal_exports_append_only() from public, anon, authenticated;
drop trigger if exists legal_exports_append_only on public.legal_exports;
create trigger legal_exports_append_only before update or delete on public.legal_exports
  for each row execute function private.legal_exports_append_only();

-- -----------------------------------------------------------------------------
-- 6. Revue des accès de l'équipe, restriction IP, accès d'urgence
-- -----------------------------------------------------------------------------
create table if not exists public.staff_access_reviews (
  id           uuid primary key default gen_random_uuid(),
  reviewer     uuid references auth.users (id) on delete set null,
  at           timestamptz not null default now(),
  summary      text check (char_length(summary) <= 2000),
  snapshot     jsonb not null default '[]'::jsonb,       -- membres, niveaux, IP, expiration au moment de la revue
  next_due_at  timestamptz not null
);
create index if not exists staff_access_reviews_at on public.staff_access_reviews (at desc);

alter table public.staff_members add column if not exists allowed_ip_prefixes text[] not null default '{}';
alter table public.staff_members add column if not exists expires_at timestamptz;
do $$ begin
  alter table public.staff_members add constraint staff_members_ip_prefixes_check check (cardinality(allowed_ip_prefixes) <= 20);
exception when duplicate_object then null; end $$;

-- -----------------------------------------------------------------------------
-- 7. Droits : tables réservées au serveur
-- -----------------------------------------------------------------------------
alter table public.org_level_history     enable row level security;
alter table public.org_merges            enable row level security;
alter table public.org_transfers         enable row level security;
alter table public.privacy_requests      enable row level security;
alter table public.legal_exports         enable row level security;
alter table public.staff_access_reviews  enable row level security;
revoke all on public.org_level_history, public.org_merges, public.org_transfers, public.privacy_requests,
  public.legal_exports, public.staff_access_reviews from anon, authenticated;
revoke update, delete, truncate on public.legal_exports from service_role;

-- -----------------------------------------------------------------------------
-- 8. Fusion de doublons (transactionnelle)
--    Toutes les tables qui pointent vers organizations(id) (clé étrangère d'une colonne) sont reprises.
--    Doublons tolérés (la ligne de la fiche gardée l'emporte) seulement pour les tables de réglages ou de liens ;
--    pour toute autre table, la moindre ligne non déplaçable annule TOUTE la fusion.
-- -----------------------------------------------------------------------------
create or replace function public.staff_merge_preview(p_merged uuid)
returns table (table_name text, column_name text, row_count bigint)
language plpgsql security definer set search_path = public
as $$
declare r record; n bigint;
begin
  for r in
    select c.conrelid::regclass as tbl, a.attname as col
      from pg_constraint c
      join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
     where c.contype = 'f' and c.confrelid = 'public.organizations'::regclass and array_length(c.conkey, 1) = 1
     order by 1, 2
  loop
    execute format('select count(*) from %s where %I = $1', r.tbl, r.col) into n using p_merged;
    if n > 0 then
      table_name := r.tbl::text; column_name := r.col; row_count := n;
      return next;
    end if;
  end loop;
end;
$$;

create or replace function public.staff_merge_organizations(p_kept uuid, p_merged uuid, p_by uuid, p_reason text)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  k public.organizations;
  m public.organizations;
  r record;
  rec record;
  moved bigint;
  skipped bigint;
  n bigint;
  details jsonb := '[]'::jsonb;
  dup_members bigint := 0;
  dropped_links bigint := 0;
  tolerant text[] := array[
    'organization_members', 'rules', 'behavior_profiles', 'invoice_sequences', 'reputation_reports', 'org_channels',
    'org_relationships', 'integrations', 'external_refs', 'domain_watch', 'certified_change_receipts', 'alert_routes',
    'partner_portfolios'];
  merge_id uuid;
begin
  if p_kept is null or p_merged is null or p_kept = p_merged then
    raise exception 'Choisissez deux fiches différentes.';
  end if;
  -- Verrous dans un ordre stable (évite les interblocages entre deux fusions croisées)
  perform 1 from public.organizations where id in (p_kept, p_merged) order by id for update;
  select * into k from public.organizations where id = p_kept;
  select * into m from public.organizations where id = p_merged;
  if k.id is null or m.id is null then
    raise exception 'Fiche introuvable.';
  end if;
  if k.kind <> m.kind then
    raise exception 'Les deux fiches ne sont pas du même type (entreprise / partenaire).';
  end if;

  perform set_config('sentinelle.staff_user', coalesce(p_by::text, ''), true);
  perform set_config('sentinelle.level_reason', 'Fusion de doublons', true);

  -- Membres présents dans les deux fiches : la fiche gardée l'emporte
  delete from public.organization_members mm
   where mm.organization_id = p_merged
     and exists (
       select 1 from public.organization_members km
        where km.organization_id = p_kept
          and ((mm.user_id is not null and km.user_id = mm.user_id) or lower(km.email) = lower(mm.email)));
  get diagnostics dup_members = row_count;

  -- Liens entre les deux fiches : sans objet une fois fusionnées
  delete from public.org_relationships
   where (customer_org_id = p_kept and supplier_org_id = p_merged) or (customer_org_id = p_merged and supplier_org_id = p_kept);
  get diagnostics n = row_count;
  dropped_links := dropped_links + n;
  delete from public.partner_portfolios
   where (partner_org_id = p_kept and client_org_id = p_merged) or (partner_org_id = p_merged and client_org_id = p_kept);
  get diagnostics n = row_count;
  dropped_links := dropped_links + n;

  -- Historique des niveaux de la fiche absorbée : gardé, mais marqué comme tel
  update public.org_level_history
     set organization_id = p_kept,
         reason = left('Fiche absorbée « ' || m.name || ' »' || coalesce(' : ' || reason, ''), 500)
   where organization_id = p_merged;

  for r in
    select c.conrelid::regclass as tbl, c.conrelid::regclass::text as tname, a.attname as col
      from pg_constraint c
      join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
     where c.contype = 'f' and c.confrelid = 'public.organizations'::regclass and array_length(c.conkey, 1) = 1
     order by 2, 3
  loop
    moved := 0; skipped := 0;
    begin
      execute format('update %s set %I = $1 where %I = $2', r.tbl, r.col, r.col) using p_kept, p_merged;
      get diagnostics moved = row_count;
    exception when unique_violation then
      if not (replace(r.tname, 'public.', '') = any (tolerant)) then
        raise exception 'Fusion impossible : des lignes de « % » existent dans les deux fiches et ne peuvent pas être réunies.', r.tname;
      end if;
      -- Ligne par ligne : les doublons restent sur la fiche absorbée (supprimés avec elle)
      for rec in execute format('select ctid from %s where %I = $1', r.tbl, r.col) using p_merged loop
        begin
          execute format('update %s set %I = $1 where ctid = $2', r.tbl, r.col) using p_kept, rec.ctid;
          moved := moved + 1;
        exception when unique_violation then
          skipped := skipped + 1;
        end;
      end loop;
    end;
    if moved > 0 or skipped > 0 then
      details := details || jsonb_build_object('table', r.tname, 'column', r.col, 'moved', moved, 'duplicates', skipped);
    end if;
  end loop;

  -- Identité : la fiche gardée complète ce qui lui manque (SIREN, TVA, domaines)
  update public.organizations set siren = null, slug = null where id = p_merged;
  update public.organizations
     set siren = coalesce(k.siren, m.siren),
         vat_number = coalesce(k.vat_number, m.vat_number),
         email_domains = (select coalesce(array_agg(distinct d order by d), '{}') from unnest(k.email_domains || m.email_domains) d)
   where id = p_kept;

  insert into public.org_merges (kept_id, merged_id, by, reason, summary)
  values (p_kept, p_merged, p_by, left(p_reason, 1000), jsonb_build_object(
    'merged', jsonb_build_object('name', m.name, 'siren', m.siren, 'kind', m.kind, 'level', m.certification_level, 'created_at', m.created_at),
    'kept', jsonb_build_object('name', k.name, 'siren', k.siren, 'level', k.certification_level),
    'duplicate_members', dup_members,
    'dropped_links', dropped_links,
    'tables', details))
  returning id into merge_id;

  delete from public.organizations where id = p_merged;

  return jsonb_build_object('merge_id', merge_id, 'duplicate_members', dup_members, 'dropped_links', dropped_links, 'tables', details);
end;
$$;

-- -----------------------------------------------------------------------------
-- 9. Transfert de propriété d'un espace
-- -----------------------------------------------------------------------------
create or replace function public.staff_transfer_organization(p_org uuid, p_member uuid, p_by uuid, p_reason text, p_demote boolean)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  target public.organization_members;
  prev uuid[];
  t_id uuid;
begin
  perform 1 from public.organizations where id = p_org for update;
  if not found then raise exception 'Entreprise introuvable.'; end if;
  select * into target from public.organization_members where id = p_member and organization_id = p_org;
  if target.id is null then raise exception 'Ce membre n''appartient pas à cette entreprise.'; end if;
  if not target.is_active or target.user_id is null then
    raise exception 'Le nouveau dirigeant doit être un membre actif disposant d''un compte.';
  end if;
  if char_length(coalesce(p_reason, '')) < 5 then raise exception 'Indiquez le motif.'; end if;

  select coalesce(array_agg(user_id order by created_at), '{}') into prev
    from public.organization_members
   where organization_id = p_org and role = 'owner' and is_active and id <> p_member;

  update public.organization_members set role = 'owner' where id = p_member;
  if p_demote then
    update public.organization_members set role = 'admin'
     where organization_id = p_org and role = 'owner' and id <> p_member;
  end if;

  insert into public.org_transfers (organization_id, from_user, to_user, by, reason)
  values (p_org, prev[1], target.user_id, p_by, left(p_reason, 1000))
  returning id into t_id;

  return jsonb_build_object('transfer_id', t_id, 'previous_owners', coalesce(array_length(prev, 1), 0), 'demoted', p_demote);
end;
$$;

-- -----------------------------------------------------------------------------
-- 10. Recherche d'un compte par adresse (demandes RGPD, accès d'urgence) — sans parcourir toute la liste
-- -----------------------------------------------------------------------------
create or replace function public.staff_user_id_by_email(p_email text)
returns uuid
language sql stable security definer set search_path = ''
as $$
  select id from auth.users where lower(email) = lower(trim(p_email)) limit 1;
$$;

revoke all on function public.staff_merge_preview(uuid) from public, anon, authenticated;
revoke all on function public.staff_merge_organizations(uuid, uuid, uuid, text) from public, anon, authenticated;
revoke all on function public.staff_transfer_organization(uuid, uuid, uuid, text, boolean) from public, anon, authenticated;
revoke all on function public.staff_user_id_by_email(text) from public, anon, authenticated;
grant execute on function public.staff_merge_preview(uuid) to service_role;
grant execute on function public.staff_merge_organizations(uuid, uuid, uuid, text) to service_role;
grant execute on function public.staff_transfer_organization(uuid, uuid, uuid, text, boolean) to service_role;
grant execute on function public.staff_user_id_by_email(text) to service_role;
