-- =============================================================================
-- 0022 — BOUCLE DE CONTRÔLE DES PAIEMENTS : journal des contre-appels.
--   Additif uniquement. Rejouable (IF NOT EXISTS).
--   La validation d'un virement par une deuxième personne, le délai d'attente après un
--   changement d'IBAN et la saisie manuelle d'un changement reçu n'ont pas besoin de
--   nouvelles tables : ils s'appuient sur payments, bank_accounts, agent_proposals, events.
-- =============================================================================

create table if not exists public.callback_logs (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  alert_id        uuid references public.alerts (id) on delete set null,
  proposal_id     uuid references public.agent_proposals (id) on delete set null,
  bank_account_id uuid references public.bank_accounts (id) on delete set null,
  person_called   text not null,                              -- qui a été appelé (nom)
  number_source   text not null check (number_source in ('on_file', 'other')),  -- numéro déjà connu, ou autre
  number_last4    text check (number_last4 ~ '^[0-9]{4}$'),   -- 4 derniers chiffres seulement
  outcome         text not null check (outcome in ('confirmed', 'denied', 'no_answer')),
  note            text,
  called_by       uuid not null references public.organization_members (id),
  created_at      timestamptz not null default now()
);
create index if not exists callback_logs_alert_idx on public.callback_logs (organization_id, alert_id, created_at desc);

alter table public.callback_logs enable row level security;
-- Lecture par les membres de l'entreprise ; écriture par le serveur seulement (journal non modifiable).
drop policy if exists "contre-appels: lecture" on public.callback_logs;
create policy "contre-appels: lecture" on public.callback_logs for select to authenticated using (public.is_org_member(organization_id));
