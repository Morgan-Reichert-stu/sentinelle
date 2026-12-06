-- =============================================================================
-- 0019 — Lettre mensuelle « Le mois de la fraude »
-- Abonnés à la newsletter : chiffres agrégés du réseau + conseils.
-- Aucune policy client : seul le code serveur (client admin / service_role)
-- lit et écrit cette table. La RLS activée bloque tout accès anon / authenticated.
-- =============================================================================

create table public.newsletter_subscribers (
  id                 uuid primary key default gen_random_uuid(),
  email              text not null unique
                     check (email = lower(email) and length(email) <= 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  organization_id    uuid references public.organizations (id) on delete set null,
  source             text not null default 'public' check (source in ('console', 'public')),
  status             text not null default 'active' check (status in ('active', 'unsubscribed')),
  unsubscribe_token  text not null unique,
  created_at         timestamptz not null default now()
);
create index on public.newsletter_subscribers (status);

alter table public.newsletter_subscribers enable row level security;
-- Volontairement aucune policy.
