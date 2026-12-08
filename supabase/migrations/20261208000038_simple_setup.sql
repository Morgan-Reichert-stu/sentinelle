-- =============================================================================
-- INSTALLATION SIMPLIFIÉE DES TPE (8 décembre 2026)
--  1. Deux nouvelles preuves de domaine, sans manipulation DNS :
--     - registry_holder : le titulaire officiel du .fr (annuaire AFNIC) est l'entreprise attestée par le partenaire ;
--     - admin_mailbox   : lien de confirmation reçu sur admin@ / postmaster@ / webmaster@ du domaine.
--  2. Jetons de confirmation par boîte réservée (domain_proofs), à usage unique, 48 h.
--  3. Fournisseurs transmis par le partenaire (lus dans le FEC du client, côté navigateur du partenaire),
--     importés dans l'espace du client à son activation. Aucun montant ni écriture n'est conservé ici.
-- =============================================================================

alter table public.org_channels drop constraint if exists org_channels_proof_check;
alter table public.org_channels add constraint org_channels_proof_check
  check (proof in ('dns_txt', 'email_code', 'open_banking', 'bank_letter', 'sms_code', 'manual', 'registry_holder', 'admin_mailbox'));

create table if not exists public.domain_proofs (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  channel_id      uuid not null references public.org_channels(id) on delete cascade,
  mailbox         text not null check (mailbox ~ '^(admin|postmaster|webmaster|hostmaster)@[a-z0-9.-]+$'),
  token_hash      text not null unique,
  requested_by    uuid references auth.users(id) on delete set null,
  expires_at      timestamptz not null,
  used_at         timestamptz,
  created_at      timestamptz not null default now()
);
create index if not exists domain_proofs_org_idx on public.domain_proofs (organization_id, created_at desc);
alter table public.domain_proofs enable row level security;
revoke all on public.domain_proofs from anon, authenticated;
comment on table public.domain_proofs is 'Preuve de domaine par lien envoyé à une boîte réservée (admin@, postmaster@…). Serveur seulement.';

-- Fournisseurs transmis par le partenaire : noms et numéros de compte auxiliaire seulement
alter table public.partner_portfolios add column if not exists supplier_seed jsonb;
alter table public.partner_portfolios add column if not exists supplier_seed_count int;
comment on column public.partner_portfolios.supplier_seed is 'Liste [{name, auxNum}] lue par le partenaire dans le FEC du client, importée à l''activation puis effacée.';

-- Purge : jetons expirés depuis 7 jours, listes de fournisseurs jamais activées après 60 jours
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'purge-simple-setup';
    perform cron.schedule('purge-simple-setup', '55 3 * * *', $c$
      delete from public.domain_proofs where expires_at < now() - interval '7 days';
      update public.partner_portfolios set supplier_seed = null where supplier_seed is not null and created_at < now() - interval '60 days';
    $c$);
  end if;
end $$;
