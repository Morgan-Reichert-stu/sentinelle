-- =============================================================================
-- 0006 — PROTECTION : surveillance des domaines sosies, changements de RIB
--        certifiés diffusés aux clients, base de menaces (statuts gradués,
--        contestation), mini-formations.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. SURVEILLANCE DES DOMAINES SOSIES
-- -----------------------------------------------------------------------------
create table public.domain_watch (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid not null references public.organizations (id) on delete cascade,
  watched_domain   text not null,                 -- notre domaine
  lookalike_domain text not null,                 -- le domaine qui l'imite
  technique        text not null,                 -- 'faute de frappe', 'extension', 'mot ajouté'…
  source           text not null check (source in ('dns', 'ct_log', 'email', 'demo')),
  status           text not null default 'open' check (status in ('open', 'reported', 'dismissed')),
  clients_warned   boolean not null default false,
  first_seen       timestamptz not null default now(),
  resolved_by      uuid references auth.users (id) on delete set null,
  resolved_at      timestamptz,
  unique (organization_id, lookalike_domain)
);
create index on public.domain_watch (organization_id, status);

-- -----------------------------------------------------------------------------
-- 2. CHANGEMENTS DE RIB CERTIFIÉS (côté fournisseur) ET RÉCEPTION (côté clients)
-- -----------------------------------------------------------------------------
create table public.certified_changes (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid not null references public.organizations (id) on delete cascade,
  kind             text not null default 'iban' check (kind in ('iban')),
  old_iban         text,
  new_iban         text not null,
  new_bank         text,
  status           text not null default 'published' check (status in ('published', 'cancelled')),
  created_by       uuid references auth.users (id) on delete set null,
  created_at       timestamptz not null default now()
);

create table public.certified_change_receipts (
  id                        uuid primary key default gen_random_uuid(),
  change_id                 uuid not null references public.certified_changes (id) on delete cascade,
  customer_org_id           uuid not null references public.organizations (id) on delete cascade,
  customer_counterparty_id  uuid references public.counterparties (id) on delete set null,
  status                    text not null default 'pending' check (status in ('pending', 'applied', 'dismissed')),
  applied_by                uuid references auth.users (id) on delete set null,
  applied_at                timestamptz,
  created_at                timestamptz not null default now(),
  unique (change_id, customer_org_id)
);
create index on public.certified_change_receipts (customer_org_id, status);

-- -----------------------------------------------------------------------------
-- 3. BASE DE MENACES : catégorie, libellé public, contestations
-- -----------------------------------------------------------------------------
alter table public.reputation_entries drop constraint reputation_entries_kind_check;
alter table public.reputation_entries add constraint reputation_entries_kind_check
  check (kind in ('email', 'domain', 'phone', 'iban', 'url'));
alter table public.reputation_entries
  add column category text check (category in ('fake_rib', 'ceo_fraud', 'phishing', 'fake_advisor', 'investment_scam', 'other')),
  add column label text check (char_length(label) <= 200);  -- description publique, sans donnée personnelle

create or replace function public.normalize_identifier(kind text, raw text)
returns text
language sql immutable
as $$
  select case kind
    when 'email'  then lower(trim(raw))
    when 'domain' then regexp_replace(lower(trim(raw)), '^www\.', '')
    when 'phone'  then regexp_replace(regexp_replace(raw, '[^0-9+]', '', 'g'), '^0', '+33')
    when 'iban'   then upper(regexp_replace(raw, '\s', '', 'g'))
    when 'url'    then regexp_replace(lower(trim(raw)), '/+$', '')
  end;
$$;

-- Consultation enrichie : statut, compteurs, catégorie, libellé, dates. Jamais QUI a signalé.
drop function public.lookup_identifier(text, text);
create function public.lookup_identifier(kind text, raw text)
returns table (status text, fraud_reports int, legit_reports int, source text, category text, label text, first_seen timestamptz, last_seen timestamptz, entry_id uuid)
language sql stable security definer set search_path = public
as $$
  select r.status, r.fraud_reports, r.legit_reports, r.source, r.category, r.label, r.first_seen, r.last_seen, r.id
  from public.reputation_entries r
  where r.kind = lookup_identifier.kind and r.value_hash = public.identifier_hash(lookup_identifier.kind, raw);
$$;
revoke all on function public.lookup_identifier(text, text) from public, anon;
grant execute on function public.lookup_identifier(text, text) to authenticated, service_role;

-- Chiffres agrégés (aucune valeur ni empreinte exposée)
create or replace function public.threat_stats()
returns table (kind text, status text, n bigint)
language sql stable security definer set search_path = public
as $$
  select r.kind, r.status, count(*) from public.reputation_entries r group by r.kind, r.status;
$$;
revoke all on function public.threat_stats() from public, anon;
grant execute on function public.threat_stats() to authenticated, service_role;

-- Inscription par une source de menaces (démo / flux publics) : service_role uniquement
create or replace function public.seed_threat(kind text, raw text, status text, category text, label text)
returns void
language sql security definer set search_path = public
as $$
  insert into public.reputation_entries (kind, value_hash, status, source, category, label)
  values (kind, public.identifier_hash(kind, raw), status, 'threat_feed', category, label)
  on conflict (kind, value_hash) do update set status = excluded.status, category = excluded.category, label = excluded.label, last_seen = now();
$$;
revoke all on function public.seed_threat(text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.seed_threat(text, text, text, text, text) to service_role;

-- Contestation : toute personne concernée peut demander une révision ou un retrait
create table public.reputation_disputes (
  id               uuid primary key default gen_random_uuid(),
  entry_id         uuid not null references public.reputation_entries (id) on delete cascade,
  organization_id  uuid references public.organizations (id) on delete set null,
  requester_name   text not null check (char_length(requester_name) between 2 and 120),
  requester_email  text not null,
  reason           text not null check (char_length(reason) between 10 and 2000),
  status           text not null default 'open' check (status in ('open', 'accepted', 'rejected')),
  created_at       timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 4. MINI-FORMATIONS
-- -----------------------------------------------------------------------------
create table public.training_completions (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid not null references public.organizations (id) on delete cascade,
  member_id        uuid not null references public.organization_members (id) on delete cascade,
  module_id        text not null check (char_length(module_id) <= 60),
  alert_id         uuid references public.alerts (id) on delete set null,
  score            int not null check (score >= 0),
  total            int not null check (total > 0),
  completed_at     timestamptz not null default now()
);
create index on public.training_completions (organization_id, completed_at desc);

-- -----------------------------------------------------------------------------
-- RLS
-- -----------------------------------------------------------------------------
alter table public.domain_watch              enable row level security;
alter table public.certified_changes         enable row level security;
alter table public.certified_change_receipts enable row level security;
alter table public.reputation_disputes       enable row level security;
alter table public.training_completions      enable row level security;

create policy "domaines: lecture" on public.domain_watch for select using (public.is_org_member(organization_id));
create policy "domaines: traitement" on public.domain_watch for update using (public.has_org_role(organization_id, array['owner','admin','manager']::public.member_role[]));

create policy "changements: lecture" on public.certified_changes for select using (public.is_org_member(organization_id));
create policy "réceptions: lecture" on public.certified_change_receipts for select using (public.is_org_member(customer_org_id));

create policy "contestations: les siennes" on public.reputation_disputes for select using (organization_id is not null and public.is_org_member(organization_id));

create policy "formations: lecture" on public.training_completions for select using (public.is_org_member(organization_id));
create policy "formations: enregistrer la sienne" on public.training_completions for insert
  with check (exists (select 1 from public.organization_members m where m.id = member_id and m.user_id = auth.uid() and m.organization_id = training_completions.organization_id));
-- Écritures sensibles (diffusion, contestations, inscriptions) : côté serveur uniquement.
