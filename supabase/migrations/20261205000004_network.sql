-- =============================================================================
-- 0004 — RÉSEAU SENTINELLE : pages entreprise certifiées, relations entre
--        entreprises, invitations, demandes de vérification (« double facteur
--        entre entreprises »), notifications (dont alertes d'usurpation).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Page entreprise : informations publiques + niveau de certification
-- -----------------------------------------------------------------------------
alter table public.organizations
  add column slug                     text unique check (slug ~ '^[a-z0-9-]{2,80}$'),
  add column certification_level      int not null default 0 check (certification_level between 0 and 4),
  add column registry_verified        boolean not null default false,  -- SIREN trouvé au registre
  add column representative_name      text,                            -- dirigeant déclaré
  add column representative_verified  boolean not null default false,  -- dirigeant vérifié
  add column description              text check (char_length(description) <= 600),
  add column website                  text,
  add column payment_terms            text check (char_length(payment_terms) <= 300),
  add column security_policy          text check (char_length(security_policy) <= 600);

create unique index organizations_siren_unique on public.organizations (siren) where siren is not null;

-- -----------------------------------------------------------------------------
-- Canaux officiels déclarés et prouvés : domaines, IBAN, contacts de confiance
-- -----------------------------------------------------------------------------
create table public.org_channels (
  id                uuid primary key default gen_random_uuid(),
  organization_id   uuid not null references public.organizations (id) on delete cascade,
  kind              text not null check (kind in ('domain', 'iban', 'contact')),
  value             text not null,                -- domaine, IBAN normalisé ou téléphone
  value_hash        text not null,                -- empreinte pour les vérifications croisées
  label             text,                         -- rôle du contact, banque…
  contact_name      text,
  status            text not null default 'pending' check (status in ('pending', 'verified', 'revoked')),
  proof             text check (proof in ('dns_txt', 'email_code', 'open_banking', 'bank_letter', 'sms_code', 'manual')),
  challenge         text,                         -- code DNS / SMS à valider (démo : affiché)
  verified_at       timestamptz,
  created_at        timestamptz not null default now(),
  unique (organization_id, kind, value_hash)
);
create index on public.org_channels (kind, value_hash) where status = 'verified';

-- -----------------------------------------------------------------------------
-- Relations entre entreprises (client ⇄ fournisseur)
-- -----------------------------------------------------------------------------
create table public.org_relationships (
  id                        uuid primary key default gen_random_uuid(),
  customer_org_id           uuid not null references public.organizations (id) on delete cascade,
  supplier_org_id           uuid not null references public.organizations (id) on delete cascade,
  customer_counterparty_id  uuid references public.counterparties (id) on delete set null, -- la fiche tiers chez le client
  status                    text not null default 'active' check (status in ('active', 'removed')),
  created_at                timestamptz not null default now(),
  unique (customer_org_id, supplier_org_id),
  check (customer_org_id <> supplier_org_id)
);

-- -----------------------------------------------------------------------------
-- Invitations à rejoindre le réseau
-- -----------------------------------------------------------------------------
create table public.network_invitations (
  id               uuid primary key default gen_random_uuid(),
  inviter_org_id   uuid not null references public.organizations (id) on delete cascade,
  invited_by       uuid references public.organization_members (id) on delete set null,
  counterparty_id  uuid references public.counterparties (id) on delete set null,
  company_name     text not null,
  email            text not null,
  siren            text,
  message          text check (char_length(message) <= 500),
  token_hash       text not null unique,          -- le jeton n'est jamais stocké en clair
  status           text not null default 'sent' check (status in ('sent', 'opened', 'joined', 'expired', 'cancelled')),
  joined_org_id    uuid references public.organizations (id) on delete set null,
  created_at       timestamptz not null default now(),
  expires_at       timestamptz not null default now() + interval '30 days'
);
create index on public.network_invitations (inviter_org_id, created_at desc);

-- -----------------------------------------------------------------------------
-- Demandes de vérification (double facteur entre entreprises)
-- -----------------------------------------------------------------------------
create table public.verification_requests (
  id                uuid primary key default gen_random_uuid(),
  requester_org_id  uuid not null references public.organizations (id) on delete cascade,
  target_org_id     uuid not null references public.organizations (id) on delete cascade,
  counterparty_id   uuid references public.counterparties (id) on delete set null,
  alert_id          uuid references public.alerts (id) on delete set null,
  subject_type      text not null check (subject_type in ('email', 'payment', 'bank_account')),
  subject_id        uuid,
  question          text not null,
  context           jsonb not null default '{}',  -- uniquement des infos nécessaires (IBAN masqué…)
  status            text not null default 'pending' check (status in ('pending', 'confirmed', 'denied', 'expired')),
  requested_by      uuid references public.organization_members (id) on delete set null,
  responded_by      uuid references auth.users (id) on delete set null,
  response_note     text check (char_length(response_note) <= 500),
  created_at        timestamptz not null default now(),
  responded_at      timestamptz,
  expires_at        timestamptz not null default now() + interval '24 hours'
);
create index on public.verification_requests (target_org_id, status, created_at desc);
create index on public.verification_requests (requester_org_id, created_at desc);
create index on public.verification_requests (alert_id);

-- -----------------------------------------------------------------------------
-- Notifications d'entreprise (usurpation détectée, demande reçue, invitation…)
-- -----------------------------------------------------------------------------
create table public.org_notifications (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid not null references public.organizations (id) on delete cascade,
  kind             text not null check (kind in ('impersonation', 'verification', 'invitation', 'relationship', 'info')),
  title            text not null,
  body             text,
  link             text,
  is_read          boolean not null default false,
  created_at       timestamptz not null default now()
);
create index on public.org_notifications (organization_id, is_read, created_at desc);

-- L'enquête retient le tiers identifié (utile pour proposer une vérification)
alter table public.investigations add column counterparty_id uuid references public.counterparties (id) on delete set null;

-- -----------------------------------------------------------------------------
-- RLS
-- -----------------------------------------------------------------------------
alter table public.org_channels          enable row level security;
alter table public.org_relationships     enable row level security;
alter table public.network_invitations   enable row level security;
alter table public.verification_requests enable row level security;
alter table public.org_notifications     enable row level security;

create policy "canaux: lecture interne" on public.org_channels
  for select using (public.is_org_member(organization_id));
create policy "canaux: gestion admin" on public.org_channels
  for all using (public.has_org_role(organization_id, array['owner','admin']::public.member_role[]))
  with check (public.has_org_role(organization_id, array['owner','admin']::public.member_role[]));

create policy "relations: les deux parties" on public.org_relationships
  for select using (public.is_org_member(customer_org_id) or public.is_org_member(supplier_org_id));

create policy "invitations: l'invitant" on public.network_invitations
  for select using (public.is_org_member(inviter_org_id));
create policy "invitations: création" on public.network_invitations
  for insert with check (public.has_org_role(inviter_org_id, array['owner','admin','manager','accountant']::public.member_role[]));

create policy "vérifications: les deux parties" on public.verification_requests
  for select using (public.is_org_member(requester_org_id) or public.is_org_member(target_org_id));
create policy "vérifications: demande" on public.verification_requests
  for insert with check (public.has_org_role(requester_org_id, array['owner','admin','manager','accountant','employee']::public.member_role[]));
-- Les réponses passent par le serveur (contrôle des droits du valideur + effets chez le demandeur).

create policy "notifications: lecture" on public.org_notifications
  for select using (public.is_org_member(organization_id));
create policy "notifications: marquer lu" on public.org_notifications
  for update using (public.is_org_member(organization_id));

alter publication supabase_realtime add table public.verification_requests;

-- -----------------------------------------------------------------------------
-- IBAN confirmé directement par le partenaire via le réseau
-- -----------------------------------------------------------------------------
alter table public.bank_accounts drop constraint bank_accounts_verification_check;
alter table public.bank_accounts add constraint bank_accounts_verification_check
  check (verification in ('unverified', 'callback_ok', 'callback_failed', 'imported', 'partner_confirmed'));

-- -----------------------------------------------------------------------------
-- Signalement par le SYSTÈME (ex. un partenaire dément une demande) :
-- même logique que report_identifier, sans session utilisateur. service_role uniquement.
-- -----------------------------------------------------------------------------
create or replace function public.report_identifier_system(org uuid, kind text, raw text, verdict text)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  e public.reputation_entries;
begin
  insert into public.reputation_entries (kind, value_hash)
  values (kind, public.identifier_hash(kind, raw))
  on conflict (kind, value_hash) do update set last_seen = now()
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
revoke all on function public.report_identifier_system(uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.report_identifier_system(uuid, text, text, text) to service_role;
