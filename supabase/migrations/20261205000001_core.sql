-- =============================================================================
-- 0001 — SOCLE : entreprises (multi-tenant), membres, rôles, hiérarchie,
--        bus d'événements inter-modules, journal d'audit.
-- Principe : chaque ligne métier porte un organization_id, et la RLS garantit
-- qu'un utilisateur ne voit QUE les données des entreprises dont il est membre.
-- =============================================================================

create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- Types
-- -----------------------------------------------------------------------------
create type public.member_role as enum (
  'owner',       -- dirigeant : tous les droits
  'admin',       -- administrateur : gestion équipe + paramètres
  'manager',     -- responsable : valide dans la limite de son plafond
  'accountant',  -- comptable : factures, paiements
  'employee',    -- collaborateur : mail, contacts, calendrier
  'viewer'       -- lecture seule (ex. expert-comptable externe)
);

-- -----------------------------------------------------------------------------
-- Entreprises
-- -----------------------------------------------------------------------------
create table public.organizations (
  id            uuid primary key default gen_random_uuid(),
  name          text not null check (char_length(name) between 2 and 200),
  siren         text check (siren ~ '^[0-9]{9}$'),
  vat_number    text,
  address       text,
  country       text not null default 'FR' check (country ~ '^[A-Z]{2}$'),
  -- Domaines email officiels de l'entreprise (sert à détecter l'usurpation interne)
  email_domains text[] not null default '{}',
  created_at    timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- Profils (1-1 avec auth.users)
-- -----------------------------------------------------------------------------
create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  full_name  text,
  avatar_url text,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- Membres : rôle, hiérarchie (manager_id), plafond de validation
-- -----------------------------------------------------------------------------
create table public.organization_members (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  user_id         uuid references auth.users (id) on delete set null, -- null = collaborateur sans compte
  full_name       text not null,
  email           text not null,
  phone           text,
  job_title       text,
  role            public.member_role not null default 'employee',
  manager_id      uuid references public.organization_members (id) on delete set null,
  approval_limit  numeric(14, 2) not null default 0 check (approval_limit >= 0),
  is_active       boolean not null default true,
  created_at      timestamptz not null default now(),
  unique (organization_id, user_id),
  unique (organization_id, email)
);
create index on public.organization_members (user_id);
create index on public.organization_members (manager_id);

-- -----------------------------------------------------------------------------
-- Fonctions d'aide pour la RLS (security definer = évite la récursion RLS)
-- -----------------------------------------------------------------------------
create or replace function public.is_org_member(org uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.organization_members m
    where m.organization_id = org and m.user_id = auth.uid() and m.is_active
  );
$$;

create or replace function public.has_org_role(org uuid, roles public.member_role[])
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.organization_members m
    where m.organization_id = org and m.user_id = auth.uid() and m.is_active
      and m.role = any (roles)
  );
$$;

-- -----------------------------------------------------------------------------
-- Bus d'événements : tout module publie ici ce qui se passe
-- (mail reçu, IBAN modifié, paiement préparé…). L'orchestrateur IA s'y abonne.
-- -----------------------------------------------------------------------------
create table public.events (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  type            text not null check (type ~ '^[a-z_]+\.[a-z_]+$'), -- ex. 'mail.received'
  source_module   text not null,
  entity_type     text,
  entity_id       uuid,
  actor_member_id uuid references public.organization_members (id) on delete set null,
  payload         jsonb not null default '{}',
  status          text not null default 'pending' check (status in ('pending', 'processing', 'done', 'failed', 'skipped')),
  created_at      timestamptz not null default now(),
  processed_at    timestamptz
);
create index on public.events (organization_id, created_at desc);
create index on public.events (status) where status in ('pending', 'processing');

-- -----------------------------------------------------------------------------
-- Journal d'audit : append-only, jamais modifiable ni supprimable via l'API
-- -----------------------------------------------------------------------------
create table public.audit_logs (
  id              bigint generated always as identity primary key,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  actor_user_id   uuid references auth.users (id) on delete set null,
  actor_kind      text not null default 'user' check (actor_kind in ('user', 'system', 'ai')),
  action          text not null,
  entity_type     text,
  entity_id       uuid,
  metadata        jsonb not null default '{}',
  created_at      timestamptz not null default now()
);
create index on public.audit_logs (organization_id, created_at desc);

-- -----------------------------------------------------------------------------
-- RLS
-- -----------------------------------------------------------------------------
alter table public.organizations        enable row level security;
alter table public.profiles             enable row level security;
alter table public.organization_members enable row level security;
alter table public.events               enable row level security;
alter table public.audit_logs           enable row level security;

create policy "org: lecture membres" on public.organizations
  for select using (public.is_org_member(id));
create policy "org: modification admin" on public.organizations
  for update using (public.has_org_role(id, array['owner', 'admin']::public.member_role[]));
-- La création d'entreprise passe par la fonction create_organization() ci-dessous.

create policy "profil: soi-même" on public.profiles
  for all using (id = auth.uid()) with check (id = auth.uid());
create policy "profil: collègues" on public.profiles
  for select using (exists (
    select 1 from public.organization_members a
    join public.organization_members b on a.organization_id = b.organization_id
    where a.user_id = auth.uid() and b.user_id = profiles.id
  ));

create policy "membres: lecture" on public.organization_members
  for select using (public.is_org_member(organization_id));
create policy "membres: gestion admin" on public.organization_members
  for all using (public.has_org_role(organization_id, array['owner', 'admin']::public.member_role[]))
  with check (public.has_org_role(organization_id, array['owner', 'admin']::public.member_role[]));

create policy "events: lecture" on public.events
  for select using (public.is_org_member(organization_id));
create policy "events: publication" on public.events
  for insert with check (public.is_org_member(organization_id));

create policy "audit: lecture admin" on public.audit_logs
  for select using (public.has_org_role(organization_id, array['owner', 'admin']::public.member_role[]));
create policy "audit: écriture" on public.audit_logs
  for insert with check (public.is_org_member(organization_id));
-- Aucune policy update/delete : le journal est immuable.

-- -----------------------------------------------------------------------------
-- Création atomique d'une entreprise + son propriétaire (appelée à l'inscription)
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

-- Profil créé automatiquement à l'inscription
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)));
  return new;
end;
$$;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
