-- =============================================================================
-- 0010 — Destinataires des alertes : qui a été prévenu, et pourquoi.
--   Calculé à la création de l'alerte à partir de alert_routes (catégorie),
--   avec remplacement des absents par leur responsable.
-- =============================================================================
alter table public.alerts add column category text
  check (category in ('fake_rib', 'ceo_fraud', 'phishing', 'lookalike', 'partner_request'));

create table public.alert_recipients (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid not null references public.organizations (id) on delete cascade,
  alert_id         uuid not null references public.alerts (id) on delete cascade,
  member_id        uuid not null references public.organization_members (id) on delete cascade,
  reason           text not null,          -- « Destinataire choisi pour les faux RIB », « Remplace Thomas Petit (congés) »…
  replaces_member_id uuid references public.organization_members (id) on delete set null,
  read_at          timestamptz,
  created_at       timestamptz not null default now(),
  unique (alert_id, member_id)
);
create index on public.alert_recipients (member_id, read_at);

alter table public.alert_recipients enable row level security;
create policy "destinataires: lecture" on public.alert_recipients for select using (public.is_org_member(organization_id));
-- Chacun marque comme lues SES alertes ; l'écriture des destinataires est réservée au système.
create policy "destinataires: lu par soi" on public.alert_recipients for update
  using (exists (select 1 from public.organization_members m where m.id = member_id and m.user_id = auth.uid()));
