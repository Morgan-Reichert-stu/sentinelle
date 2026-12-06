-- =============================================================================
-- 0026 — CONTEXTE CLIENT : ce que le chef d'orchestre sait de chaque entreprise
--   (identité, juridique, activité, finances, équipe, réseau, sécurité, conformité),
--   découpé en fiches courtes et cherchables (RAG plein texte, français). Additif, rejouable.
--   Les fiches viennent de la base de l'entreprise et des registres officiels (« curated ») ;
--   le contenu des mails n'y entre jamais (donnée non fiable).
-- =============================================================================
-- Sans accents ni majuscules : « procedure » trouve « procédure »
create or replace function public.context_fold(t text) returns text
language sql immutable parallel safe set search_path = public as $$
  select translate(lower(coalesce(t, '')), 'àâäáãåçéèêëíìîïñóòôöõúùûüýÿœæ', 'aaaaaaceeeeiiiinooooouuuuyyoa')
$$;

create table if not exists public.org_context_chunks (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  dimension       text not null check (dimension in ('identite', 'juridique', 'activite', 'finances', 'equipe', 'reseau', 'securite', 'conformite')),
  key             text not null,                    -- identifiant stable de la fiche (rejouable)
  title           text not null,
  body            text not null,
  facts           jsonb not null default '{}',      -- valeurs brutes, pour les agents
  source          text not null,                    -- d'où vient l'information
  content_trust   text not null default 'curated' check (content_trust in ('curated', 'untrusted')),
  refreshed_at    timestamptz not null default now(),
  tsv             tsvector generated always as (
                    setweight(to_tsvector('french', public.context_fold(title)), 'A') ||
                    setweight(to_tsvector('french', public.context_fold(body)), 'B')) stored,
  unique (organization_id, key)
);
create index if not exists org_context_chunks_tsv on public.org_context_chunks using gin (tsv);
create index if not exists org_context_chunks_org on public.org_context_chunks (organization_id, dimension);

alter table public.org_context_chunks enable row level security;
drop policy if exists "contexte client : lecture" on public.org_context_chunks;
create policy "contexte client : lecture" on public.org_context_chunks for select to authenticated
  using (public.is_org_member(organization_id));

-- Recherche : plein texte (racines françaises, sans accents) ; une fiche qui contient PLUS de mots
-- de la question passe devant, mais un seul mot suffit à la retrouver. Sinon : titres approchants (trigrammes).
-- SECURITY INVOKER : la RLS s'applique à l'appelant.
create or replace function public.search_org_context(p_org uuid, p_query text, p_limit int default 5)
returns table (id uuid, dimension text, key text, title text, body text, source text, rank real)
language sql stable security invoker set search_path = public, extensions as $$
  with q as (select nullif(replace(plainto_tsquery('french', public.context_fold(p_query))::text, ' & ', ' | '), '')::tsquery as tq),
  ft as (
    select c.id, c.dimension, c.key, c.title, c.body, c.source, ts_rank(c.tsv, q.tq)::real as rank
    from org_context_chunks c, q
    where c.organization_id = p_org and c.tsv @@ q.tq
  ),
  fuzzy as (
    select c.id, c.dimension, c.key, c.title, c.body, c.source, (similarity(public.context_fold(c.title), public.context_fold(p_query)) * 0.1)::real as rank
    from org_context_chunks c
    where c.organization_id = p_org and not exists (select 1 from ft) and similarity(public.context_fold(c.title), public.context_fold(p_query)) > 0.15
  )
  select * from (select * from ft union all select * from fuzzy) r
  order by rank desc
  limit greatest(1, least(coalesce(p_limit, 5), 20));
$$;

-- Outils du chef d'orchestre (registre des agents) : construire et interroger le contexte client
insert into public.agent_tools (code, description, kind, reads, writes)
values
  ('build_client_context', 'Rassemble identité, juridique, activité, finances, équipe, réseau, sécurité et conformité de l''entreprise en fiches cherchables (base de l''entreprise + registres officiels).', 'write_trace',
   array['organizations', 'counterparties', 'payments', 'invoices', 'bank_accounts', 'organization_members', 'calendar_events', 'org_relationships', 'alerts', 'domain_watch', 'training_completions', 'directory_companies'], array['org_context_chunks']),
  ('search_client_context', 'Recherche plein texte dans les fiches de contexte de l''entreprise analysée.', 'read', array['org_context_chunks'], array[]::text[])
on conflict (code) do nothing;
insert into public.agent_tool_grants (agent_code, tool_code)
values ('leader', 'build_client_context'), ('leader', 'search_client_context'), ('assistant', 'search_client_context')
on conflict do nothing;
