-- =============================================================================
-- 0028 — APPELS VOCAUX (Twilio Voice). Additif, rejouable.
--   - l'assistant répond aussi au téléphone (canal « phone ») ;
--   - suivi des appels d'alerte critique (décroché, confirmé, sans réponse → responsable appelé).
-- =============================================================================
alter table public.assistant_messages drop constraint if exists assistant_messages_channel_check;
alter table public.assistant_messages add constraint assistant_messages_channel_check check (channel in ('console', 'whatsapp', 'phone'));

create table if not exists public.alert_calls (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  alert_id        uuid not null references public.alerts (id) on delete cascade,
  member_id       uuid not null references public.organization_members (id) on delete cascade,
  call_sid        text unique,
  status          text not null default 'queued',   -- queued, ringing, in-progress, completed, no-answer, busy, failed, canceled
  acknowledged_at timestamptz,                      -- la personne a appuyé sur 1
  escalated_to    uuid references public.organization_members (id) on delete set null,
  depth           smallint not null default 0,      -- 0 = destinataire, 1 = son responsable
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index if not exists alert_calls_alert on public.alert_calls (alert_id);
alter table public.alert_calls enable row level security;
drop policy if exists "appels d'alerte : lecture" on public.alert_calls;
create policy "appels d'alerte : lecture" on public.alert_calls for select to authenticated using (public.is_org_member(organization_id));
