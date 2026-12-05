-- =============================================================================
-- 0008 — Équipe (destinataires des alertes), connecteurs RH, historique des
--        menaces pour les indicateurs.
-- =============================================================================

-- Les connecteurs RH relient aussi des salariés et des absences à l'outil source
alter table public.external_refs drop constraint external_refs_entity_type_check;
alter table public.external_refs add constraint external_refs_entity_type_check
  check (entity_type in ('counterparty', 'contact', 'bank_account', 'email', 'payment', 'invoice', 'member', 'calendar_event'));

-- Source d'un membre / d'une absence (saisie manuelle ou synchronisée depuis le SIRH)
alter table public.organization_members add column source text not null default 'manual' check (source in ('manual', 'sirh', 'directory'));
alter table public.calendar_events add column source text not null default 'manual' check (source in ('manual', 'sirh', 'calendar'));

-- Qui reçoit quelles alertes (par catégorie de menace)
create table public.alert_routes (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid not null references public.organizations (id) on delete cascade,
  category         text not null check (category in ('fake_rib', 'ceo_fraud', 'phishing', 'lookalike', 'partner_request')),
  member_id        uuid references public.organization_members (id) on delete cascade,  -- null = toute l'équipe
  unique (organization_id, category, member_id)
);
alter table public.alert_routes enable row level security;
create policy "routage: lecture" on public.alert_routes for select using (public.is_org_member(organization_id));
create policy "routage: gestion admin" on public.alert_routes for all
  using (public.has_org_role(organization_id, array['owner','admin']::public.member_role[]))
  with check (public.has_org_role(organization_id, array['owner','admin']::public.member_role[]));

-- Inscription datée par une source de menaces (démo / import d'historique)
create or replace function public.seed_threat_at(kind text, raw text, status text, category text, label text, seen timestamptz)
returns void
language sql security definer set search_path = public
as $$
  insert into public.reputation_entries (kind, value_hash, status, source, category, label, first_seen, last_seen)
  values (kind, public.identifier_hash(kind, raw), status, 'threat_feed', category, label, seen, seen)
  on conflict (kind, value_hash) do nothing;
$$;
revoke all on function public.seed_threat_at(text, text, text, text, text, timestamptz) from public, anon, authenticated;
grant execute on function public.seed_threat_at(text, text, text, text, text, timestamptz) to service_role;
