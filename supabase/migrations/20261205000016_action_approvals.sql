-- =============================================================================
-- 0016 — Validation des actions sensibles sur le téléphone (« number matching »).
--   L'ordinateur affiche un code à 2 chiffres ; la personne doit le SAISIR sur son
--   téléphone (déjà connecté) pour valider. Un simple « Accepter » ne suffit pas :
--   on évite qu'une demande lancée par un fraudeur soit validée par réflexe.
--   - Liée à UNE action et à UNE valeur (empreinte de l'IBAN, du nom de clé…) :
--     une validation ne peut pas servir pour autre chose.
--   - Expire au bout de 2 minutes, 3 essais maximum, utilisable une seule fois.
--   Aucune politique RLS : uniquement lue et écrite par le serveur (service_role),
--   le navigateur ne voit jamais le code attendu côté téléphone.
-- =============================================================================
create table public.action_approvals (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  action text not null,                 -- ex. 'rib.publish', 'iban.add', 'api_key.create'
  title text not null,                  -- ce que la personne s'apprête à faire
  detail text,                          -- valeur masquée affichée sur le téléphone
  binding_hash text not null,           -- empreinte de la valeur validée
  code text not null check (code ~ '^\d{2}$'),
  requester_device text,                -- appareil qui a demandé (pas sollicité pour valider)
  requester_agent text,                 -- « Chrome sur Linux », pour reconnaître sa demande
  status text not null default 'pending' check (status in ('pending', 'approved', 'denied', 'expired', 'consumed')),
  attempts int not null default 0,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '2 minutes',
  decided_at timestamptz,
  consumed_at timestamptz
);

create index action_approvals_user_pending on public.action_approvals (user_id, created_at desc) where status = 'pending';

alter table public.action_approvals enable row level security;
-- Pas de politique : accès serveur uniquement.
