-- =============================================================================
-- ASSISTANCE : TICKETS ET PERMANENCES (console d'équipe > Assistance, console client > Aide et support)
-- - Le serveur écrit tout (service_role). Aucune écriture directe depuis le navigateur.
-- - Un membre actif d'une entreprise LIT les tickets de son entreprise et leurs messages NON internes (RLS).
-- - Aucun accès pour anon, sauf la fonction support_on_duty() (prénom affiché, canal, fin du créneau).
-- - Pièces jointes : bucket Storage privé « support-attachments » (5 Mo, PNG/JPEG/WebP/PDF/texte),
--   lues par lien signé de courte durée après contrôle d'accès côté serveur. Purge 90 jours après fermeture.
-- =============================================================================

create sequence if not exists public.support_ticket_number_seq;

create table if not exists public.support_tickets (
  id                   uuid primary key default gen_random_uuid(),
  number               bigint not null unique default nextval('public.support_ticket_number_seq'),
  kind                 text not null check (kind in ('bug', 'signalement', 'contact', 'question')),
  subject              text not null check (char_length(subject) between 3 and 200),
  status               text not null default 'new' check (status in ('new', 'open', 'waiting_customer', 'resolved', 'closed')),
  priority             text not null default 'normal' check (priority in ('low', 'normal', 'high', 'urgent')),
  organization_id      uuid references public.organizations (id) on delete set null,
  requester_user_id    uuid references auth.users (id) on delete set null,
  requester_email      text check (requester_email is null or char_length(requester_email) <= 320),
  requester_name       text check (requester_name is null or char_length(requester_name) <= 120),
  assignee_staff_id    uuid references auth.users (id) on delete set null,
  due_at               timestamptz,
  bug_report_id        uuid references public.bug_reports (id) on delete set null,
  merged_into          uuid references public.support_tickets (id) on delete set null,
  satisfaction         smallint check (satisfaction is null or satisfaction between 1 and 5),
  satisfaction_comment text check (satisfaction_comment is null or char_length(satisfaction_comment) <= 1000),
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  closed_at            timestamptz,
  deleted_at           timestamptz,
  check (merged_into is null or merged_into <> id)
);
alter sequence public.support_ticket_number_seq owned by public.support_tickets.number;
create index if not exists support_tickets_status on public.support_tickets (status, created_at desc) where deleted_at is null;
create index if not exists support_tickets_org on public.support_tickets (organization_id, created_at desc) where deleted_at is null;
create index if not exists support_tickets_assignee on public.support_tickets (assignee_staff_id, status) where deleted_at is null;
create index if not exists support_tickets_due on public.support_tickets (due_at) where deleted_at is null and status in ('new', 'open');
create index if not exists support_tickets_bug on public.support_tickets (bug_report_id) where bug_report_id is not null;

create table if not exists public.support_messages (
  id              uuid primary key default gen_random_uuid(),
  ticket_id       uuid not null references public.support_tickets (id) on delete cascade,
  author_kind     text not null check (author_kind in ('customer', 'staff', 'system')),
  author_user_id  uuid references auth.users (id) on delete set null,
  body            text not null check (char_length(body) between 1 and 10000),
  internal        boolean not null default false,
  created_at      timestamptz not null default now(),
  -- Une note interne est toujours écrite par l'équipe (ou le système), jamais par le client
  check (not internal or author_kind <> 'customer')
);
create index if not exists support_messages_ticket on public.support_messages (ticket_id, created_at);

create table if not exists public.support_attachments (
  id            uuid primary key default gen_random_uuid(),
  ticket_id     uuid not null references public.support_tickets (id) on delete cascade,
  message_id    uuid references public.support_messages (id) on delete cascade,
  storage_path  text not null unique check (char_length(storage_path) <= 300),
  filename      text not null check (char_length(filename) between 1 and 200),
  mime          text not null check (mime in ('image/png', 'image/jpeg', 'image/webp', 'application/pdf', 'text/plain')),
  size          integer not null check (size > 0 and size <= 5242880),
  created_at    timestamptz not null default now()
);
create index if not exists support_attachments_ticket on public.support_attachments (ticket_id);

create table if not exists public.support_templates (
  id          uuid primary key default gen_random_uuid(),
  title       text not null check (char_length(title) between 3 and 120),
  body        text not null check (char_length(body) between 1 and 10000),
  help_url    text check (help_url is null or (char_length(help_url) <= 500 and help_url ~ '^(https://|/)')),
  kind        text check (kind is null or kind in ('bug', 'signalement', 'contact', 'question')),
  created_by  uuid references auth.users (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.staff_shifts (
  id             uuid primary key default gen_random_uuid(),
  staff_user_id  uuid not null references auth.users (id) on delete cascade,
  starts_at      timestamptz not null,
  ends_at        timestamptz not null,
  channel        text not null check (channel in ('tickets', 'chat', 'telephone')),
  public_name    text not null check (char_length(public_name) between 1 and 40),
  created_by     uuid references auth.users (id) on delete set null,
  created_at     timestamptz not null default now(),
  check (ends_at > starts_at and ends_at - starts_at <= interval '24 hours')
);
create index if not exists staff_shifts_time on public.staff_shifts (starts_at, ends_at);
create index if not exists staff_shifts_user on public.staff_shifts (staff_user_id, starts_at);

-- Date de mise à jour tenue par la base
create or replace function private.support_touch()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists support_tickets_touch on public.support_tickets;
create trigger support_tickets_touch before update on public.support_tickets for each row execute function private.support_touch();
drop trigger if exists support_templates_touch on public.support_templates;
create trigger support_templates_touch before update on public.support_templates for each row execute function private.support_touch();

-- -----------------------------------------------------------------------------
-- Droits : rien pour anon ; lecture seule et filtrée pour les membres des entreprises
-- -----------------------------------------------------------------------------
alter table public.support_tickets      enable row level security;
alter table public.support_messages     enable row level security;
alter table public.support_attachments  enable row level security;
alter table public.support_templates    enable row level security;
alter table public.staff_shifts         enable row level security;
revoke all on public.support_tickets, public.support_messages, public.support_attachments, public.support_templates, public.staff_shifts
  from anon, authenticated;
revoke all on sequence public.support_ticket_number_seq from anon, authenticated;

-- Colonnes visibles du client : ni l'attribution, ni l'adresse du demandeur, ni le bug interne lié
grant select (id, number, kind, subject, status, priority, organization_id, created_at, updated_at, closed_at, merged_into, satisfaction)
  on public.support_tickets to authenticated;
grant select (id, ticket_id, author_kind, body, internal, created_at) on public.support_messages to authenticated;
grant select (id, ticket_id, message_id, filename, mime, size, created_at) on public.support_attachments to authenticated;

drop policy if exists "tickets de mon entreprise" on public.support_tickets;
create policy "tickets de mon entreprise" on public.support_tickets
  for select to authenticated
  using (deleted_at is null and organization_id is not null and public.is_org_member(organization_id));

-- Accès d'un membre à un ticket (security definer : ne dépend pas des droits par colonne du client)
create or replace function public.support_can_read(p_ticket uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.support_tickets t
    where t.id = p_ticket and t.deleted_at is null and t.organization_id is not null and public.is_org_member(t.organization_id)
  );
$$;
revoke all on function public.support_can_read(uuid) from public, anon;
grant execute on function public.support_can_read(uuid) to authenticated, service_role;

create or replace function public.support_message_public(p_message uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.support_messages m where m.id = p_message and not m.internal); $$;
revoke all on function public.support_message_public(uuid) from public, anon;
grant execute on function public.support_message_public(uuid) to authenticated, service_role;

drop policy if exists "messages publics de mes tickets" on public.support_messages;
create policy "messages publics de mes tickets" on public.support_messages
  for select to authenticated
  using (not internal and public.support_can_read(ticket_id));

drop policy if exists "pièces jointes publiques de mes tickets" on public.support_attachments;
create policy "pièces jointes publiques de mes tickets" on public.support_attachments
  for select to authenticated
  using (public.support_can_read(ticket_id) and (message_id is null or public.support_message_public(message_id)));

-- Qui est de permanence MAINTENANT : prénom affiché, canal, fin du créneau. Rien d'autre (ni compte, ni planning).
create or replace function public.support_on_duty()
returns table (public_name text, channel text, ends_at timestamptz)
language sql stable security definer set search_path = ''
as $$
  select s.public_name, s.channel, s.ends_at
  from public.staff_shifts s
  join public.staff_members m on m.user_id = s.staff_user_id
  where s.starts_at <= now() and s.ends_at > now()
  order by s.ends_at
  limit 10;
$$;
revoke all on function public.support_on_duty() from public;
grant execute on function public.support_on_duty() to anon, authenticated, service_role;

-- -----------------------------------------------------------------------------
-- Bucket privé des pièces jointes (aucune politique : seul le serveur y accède)
-- -----------------------------------------------------------------------------
do $$
begin
  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('support-attachments', 'support-attachments', false, 5242880,
          array['image/png', 'image/jpeg', 'image/webp', 'application/pdf', 'text/plain'])
  on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
exception when undefined_table then
  raise notice 'Storage absent : bucket support-attachments à créer à la main (privé, 5 Mo).';
end $$;

-- -----------------------------------------------------------------------------
-- Purge : pièces jointes 90 jours après la fermeture du ticket ; tickets supprimés 12 mois après ;
-- permanences passées de plus de 12 mois. Le serveur supprime d'abord les fichiers par l'API Storage
-- (purgeSupportAttachments) ; cette tâche est le filet de sécurité.
-- -----------------------------------------------------------------------------
create or replace function public.support_expired_attachments(p_limit int default 500)
returns table (id uuid, storage_path text)
language sql stable security definer set search_path = ''
as $$
  select a.id, a.storage_path
  from public.support_attachments a
  join public.support_tickets t on t.id = a.ticket_id
  where t.closed_at is not null and t.closed_at < now() - interval '90 days' and t.status in ('resolved', 'closed')
  limit greatest(1, least(p_limit, 1000));
$$;
revoke all on function public.support_expired_attachments(int) from public, anon, authenticated;
grant execute on function public.support_expired_attachments(int) to service_role;

create or replace function private.purge_support()
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  begin
    perform set_config('storage.allow_delete_query', 'true', true);
    delete from storage.objects o
      using public.support_attachments a, public.support_tickets t
      where o.bucket_id = 'support-attachments' and o.name = a.storage_path and t.id = a.ticket_id
        and t.closed_at < now() - interval '90 days' and t.status in ('resolved', 'closed');
  exception when others then
    raise notice 'purge des fichiers Storage impossible : %', sqlerrm;
  end;
  delete from public.support_attachments a
    using public.support_tickets t
    where t.id = a.ticket_id and t.closed_at < now() - interval '90 days' and t.status in ('resolved', 'closed');
  delete from public.support_tickets where deleted_at < now() - interval '12 months';
  delete from public.staff_shifts where ends_at < now() - interval '12 months';
end;
$$;
revoke all on function private.purge_support() from public, anon, authenticated;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'sentinelle-purge-support';
    perform cron.schedule('sentinelle-purge-support', '30 4 * * *', 'select private.purge_support()');
  end if;
exception when others then
  raise notice 'pg_cron indisponible (%), purge à planifier : select private.purge_support()', sqlerrm;
end $$;

comment on table public.support_tickets is 'Tickets d''assistance (bug, signalement, contact, question). Écrits par le serveur ; lus par les membres de l''entreprise concernée.';
comment on table public.support_messages is 'Messages des tickets. internal = note de l''équipe, jamais visible du client.';
comment on table public.staff_shifts is 'Permanences de l''équipe. Exposées au public uniquement par support_on_duty() (prénom, canal, fin).';
