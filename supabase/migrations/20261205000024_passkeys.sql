-- =============================================================================
-- 0024 — SECOND FACTEUR : clés d'accès (passkeys, WebAuthn). Additif, rejouable.
--   La connexion par code reçu par mail ne suffit pas si la boîte mail est compromise :
--   une clé d'accès liée à l'appareil est demandée en plus.
--   Tables sans politique RLS : serveur seulement (comme action_approvals).
-- =============================================================================
create table if not exists public.member_passkeys (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users (id) on delete cascade,
  credential_id text not null unique,          -- identifiant de la clé (base64url)
  public_key    text not null,                 -- clé publique (base64url) ; la clé privée ne quitte jamais l'appareil
  counter       bigint not null default 0,
  transports    text[] not null default '{}',
  label         text,
  created_at    timestamptz not null default now(),
  last_used_at  timestamptz
);
create index if not exists member_passkeys_user_idx on public.member_passkeys (user_id);

create table if not exists public.webauthn_challenges (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  challenge  text not null,
  purpose    text not null check (purpose in ('register', 'authenticate')),
  expires_at timestamptz not null
);

alter table public.member_passkeys     enable row level security;
alter table public.webauthn_challenges enable row level security;
