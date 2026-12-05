-- =============================================================================
-- 0002 — MODULES MÉTIER : Contacts/Tiers, Mail, Finance (factures, paiements),
--        Calendrier. Ce schéma est le CONTRAT entre les équipes : chaque module
--        lit/écrit ses tables, et publie ses événements dans public.events.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- CONTACTS & TIERS
-- Un "tiers" (counterparty) = une entreprise ou personne avec qui on échange :
-- fournisseur, client, partenaire. C'est la "carte d'identité" que l'IA
-- compare à chaque nouvelle situation.
-- -----------------------------------------------------------------------------
create type public.counterparty_kind as enum ('supplier', 'customer', 'partner', 'other');

create table public.counterparties (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  kind            public.counterparty_kind not null default 'supplier',
  name            text not null check (char_length(name) between 1 and 200),
  legal_name      text,
  siren           text check (siren ~ '^[0-9]{9}$'),
  vat_number      text,
  country         text not null default 'FR' check (country ~ '^[A-Z]{2}$'),
  address         text,
  website         text,
  email_domains   text[] not null default '{}',   -- domaines connus et de confiance
  trust_status    text not null default 'unknown' check (trust_status in ('trusted', 'unknown', 'watch', 'blocked')),
  notes           text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index on public.counterparties (organization_id, name);

-- Personnes de contact (rattachées ou non à un tiers)
create table public.contacts (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  counterparty_id uuid references public.counterparties (id) on delete set null,
  full_name       text not null,
  email           text,
  phone           text,          -- numéro de CONFIANCE, utilisé pour le contre-appel
  job_title       text,
  is_verified     boolean not null default false,  -- coordonnées vérifiées de vive voix
  created_at      timestamptz not null default now()
);
create index on public.contacts (organization_id, email);
create index on public.contacts (counterparty_id);

-- Coordonnées bancaires avec historique : on ne MODIFIE jamais un IBAN,
-- on en ajoute un nouveau (et l'ancien passe inactif). Trace complète.
create table public.bank_accounts (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  counterparty_id uuid not null references public.counterparties (id) on delete cascade,
  iban            text not null check (iban ~ '^[A-Z]{2}[0-9]{2}[A-Z0-9]{10,30}$'),
  bic             text,
  bank_name       text,
  holder_name     text,
  is_active       boolean not null default true,
  verification    text not null default 'unverified' check (verification in ('unverified', 'callback_ok', 'callback_failed', 'imported')),
  verified_by     uuid references public.organization_members (id) on delete set null,
  verified_at     timestamptz,
  source          text not null default 'manual' check (source in ('manual', 'import', 'email', 'api')),
  created_at      timestamptz not null default now()
);
create index on public.bank_accounts (counterparty_id, is_active);
create index on public.bank_accounts (organization_id, iban);

-- -----------------------------------------------------------------------------
-- MAIL (boîte simulée pour la démo ; connecteurs Gmail/M365 en feuille de route)
-- -----------------------------------------------------------------------------
create table public.emails (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  direction       text not null default 'inbound' check (direction in ('inbound', 'outbound')),
  from_name       text,
  from_address    text not null,
  reply_to        text,
  to_addresses    text[] not null default '{}',
  subject         text not null default '',
  body_text       text not null default '',
  headers         jsonb not null default '{}',   -- SPF/DKIM/DMARC, IP, géolocalisation…
  received_at     timestamptz not null default now(),
  is_read         boolean not null default false,
  folder          text not null default 'inbox' check (folder in ('inbox', 'archive', 'sent', 'quarantine')),
  counterparty_id uuid references public.counterparties (id) on delete set null,
  contact_id      uuid references public.contacts (id) on delete set null,
  assigned_to     uuid references public.organization_members (id) on delete set null,
  created_at      timestamptz not null default now()
);
create index on public.emails (organization_id, received_at desc);

-- -----------------------------------------------------------------------------
-- FINANCE : factures (conformes FR), paiements, relevé bancaire
-- -----------------------------------------------------------------------------
create table public.invoice_sequences (
  organization_id uuid not null references public.organizations (id) on delete cascade,
  year            int not null,
  last_number     int not null default 0,
  primary key (organization_id, year)
);

create table public.invoices (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid not null references public.organizations (id) on delete cascade,
  direction        text not null check (direction in ('sale', 'purchase')),  -- client / fournisseur
  counterparty_id  uuid not null references public.counterparties (id),
  number           text,           -- attribué à l'émission, chronologique et sans trou (ventes)
  external_number  text,           -- numéro de la facture fournisseur
  status           text not null default 'draft' check (status in ('draft', 'issued', 'paid', 'cancelled')),
  issue_date       date,
  due_date         date,
  currency         text not null default 'EUR',
  total_ht         numeric(14, 2) not null default 0,
  total_tva        numeric(14, 2) not null default 0,
  total_ttc        numeric(14, 2) not null default 0,
  -- Mentions obligatoires (art. L441-9 C. com., art. 242 nonies A annexe II CGI)
  payment_terms    text not null default 'Paiement à 30 jours',
  late_penalty     text not null default 'Pénalités de retard : 3 fois le taux d''intérêt légal',
  recovery_fee     text not null default 'Indemnité forfaitaire pour frais de recouvrement : 40 €',
  bank_account_id  uuid references public.bank_accounts (id) on delete set null,  -- IBAN indiqué sur la facture
  credit_note_of   uuid references public.invoices (id),       -- avoir
  created_by       uuid references public.organization_members (id) on delete set null,
  created_at       timestamptz not null default now(),
  unique (organization_id, number)
);
create index on public.invoices (organization_id, direction, status);

create table public.invoice_lines (
  id          uuid primary key default gen_random_uuid(),
  invoice_id  uuid not null references public.invoices (id) on delete cascade,
  label       text not null,
  quantity    numeric(12, 3) not null default 1,
  unit_price  numeric(14, 2) not null default 0,
  vat_rate    numeric(5, 2) not null default 20 check (vat_rate in (0, 2.1, 5.5, 10, 20)),
  position    int not null default 0
);

-- Numérotation continue : appelée au passage draft -> issued (ventes)
create or replace function public.next_invoice_number(org uuid)
returns text
language plpgsql security definer set search_path = public
as $$
declare
  y int := extract(year from now());
  n int;
begin
  if not public.is_org_member(org) then
    raise exception 'Accès refusé';
  end if;
  insert into public.invoice_sequences (organization_id, year, last_number)
  values (org, y, 1)
  on conflict (organization_id, year)
  do update set last_number = invoice_sequences.last_number + 1
  returning last_number into n;
  return format('F-%s-%s', y, lpad(n::text, 5, '0'));
end;
$$;

-- Immutabilité : une facture émise ne peut plus être modifiée (sauf statut
-- issued -> paid/cancelled). Correction = avoir.
create or replace function public.protect_issued_invoice()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'DELETE' then
    -- Suppression en cascade (ex. suppression complète d'une entreprise) : autorisée.
    if pg_trigger_depth() > 1 then
      return old;
    end if;
    if old.status <> 'draft' then
      raise exception 'Une facture émise ne peut pas être supprimée (émettre un avoir)';
    end if;
    return old;
  end if;
  if old.status <> 'draft' then
    if (new.number, new.counterparty_id, new.issue_date, new.total_ht, new.total_tva, new.total_ttc, new.direction)
       is distinct from
       (old.number, old.counterparty_id, old.issue_date, old.total_ht, old.total_tva, old.total_ttc, old.direction) then
      raise exception 'Une facture émise est immuable (émettre un avoir)';
    end if;
  end if;
  return new;
end;
$$;
create trigger invoices_immutable
  before update or delete on public.invoices
  for each row execute function public.protect_issued_invoice();

-- Paiements sortants (virements) : c'est LE moment critique contrôlé par l'IA
create table public.payments (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  counterparty_id uuid not null references public.counterparties (id),
  invoice_id      uuid references public.invoices (id) on delete set null,
  bank_account_id uuid references public.bank_accounts (id),
  iban            text not null,      -- copie figée de l'IBAN au moment du paiement
  amount          numeric(14, 2) not null check (amount > 0),
  currency        text not null default 'EUR',
  label           text,
  status          text not null default 'draft' check (status in ('draft', 'pending_approval', 'approved', 'sent', 'cancelled')),
  risk_score      int check (risk_score between 0 and 100),
  requested_by    uuid references public.organization_members (id) on delete set null,
  approved_by     uuid references public.organization_members (id) on delete set null,
  execution_date  date,
  created_at      timestamptz not null default now(),
  sent_at         timestamptz
);
create index on public.payments (organization_id, created_at desc);
create index on public.payments (counterparty_id, created_at desc);

-- Relevé bancaire (historique importé / simulé) : sert à apprendre les habitudes
create table public.bank_transactions (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  booking_date    date not null,
  amount          numeric(14, 2) not null,     -- négatif = débit
  label           text not null,
  counterparty_id uuid references public.counterparties (id) on delete set null,
  iban            text,
  created_at      timestamptz not null default now()
);
create index on public.bank_transactions (organization_id, booking_date desc);

-- -----------------------------------------------------------------------------
-- CALENDRIER
-- -----------------------------------------------------------------------------
create table public.calendar_events (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  member_id       uuid references public.organization_members (id) on delete cascade,
  kind            text not null default 'meeting' check (kind in ('meeting', 'absence', 'travel', 'other')),
  title           text not null,
  location        text,
  country         text check (country ~ '^[A-Z]{2}$'),
  starts_at       timestamptz not null,
  ends_at         timestamptz not null,
  created_at      timestamptz not null default now(),
  check (ends_at >= starts_at)
);
create index on public.calendar_events (organization_id, starts_at);
create index on public.calendar_events (member_id, starts_at);

-- -----------------------------------------------------------------------------
-- RLS générique pour toutes les tables d'organisation
--  - lecture : tout membre actif
--  - écriture : tout membre sauf 'viewer'
--  - suppression : owner/admin
-- Les tables financières sont restreintes plus bas.
-- -----------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array['counterparties', 'contacts', 'emails', 'calendar_events', 'bank_transactions']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format($p$create policy "lecture membres" on public.%I for select using (public.is_org_member(organization_id))$p$, t);
    execute format($p$create policy "insertion membres" on public.%I for insert with check (public.has_org_role(organization_id, array['owner','admin','manager','accountant','employee']::public.member_role[]))$p$, t);
    execute format($p$create policy "modification membres" on public.%I for update using (public.has_org_role(organization_id, array['owner','admin','manager','accountant','employee']::public.member_role[]))$p$, t);
    execute format($p$create policy "suppression admin" on public.%I for delete using (public.has_org_role(organization_id, array['owner','admin']::public.member_role[]))$p$, t);
  end loop;

  foreach t in array array['bank_accounts', 'invoices', 'payments']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format($p$create policy "lecture membres" on public.%I for select using (public.is_org_member(organization_id))$p$, t);
    execute format($p$create policy "écriture finance" on public.%I for insert with check (public.has_org_role(organization_id, array['owner','admin','manager','accountant']::public.member_role[]))$p$, t);
    execute format($p$create policy "modification finance" on public.%I for update using (public.has_org_role(organization_id, array['owner','admin','manager','accountant']::public.member_role[]))$p$, t);
    execute format($p$create policy "suppression admin" on public.%I for delete using (public.has_org_role(organization_id, array['owner','admin']::public.member_role[]))$p$, t);
  end loop;
end $$;

alter table public.invoice_lines enable row level security;
create policy "lignes: via facture" on public.invoice_lines
  for all using (exists (select 1 from public.invoices i where i.id = invoice_id and public.is_org_member(i.organization_id)))
  with check (exists (
    select 1 from public.invoices i
    where i.id = invoice_id
      and public.has_org_role(i.organization_id, array['owner','admin','manager','accountant']::public.member_role[])
  ));

alter table public.invoice_sequences enable row level security;
create policy "séquences: lecture" on public.invoice_sequences
  for select using (public.is_org_member(organization_id));
-- Écriture uniquement via next_invoice_number() (security definer).
