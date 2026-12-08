-- =============================================================================
-- SUIVI D'ACTIVITÉ DU SITE (console d'équipe > Activité et audit)
-- Mesure d'audience minimale, exemptée de consentement (CNIL) : compteurs agrégés par jour,
-- espace et adresse normalisée. Aucun cookie, aucune IP, aucun identifiant de personne.
-- Écrit uniquement par le serveur (service_role) ; lu uniquement par la console d'équipe.
-- =============================================================================

create table if not exists public.site_activity (
  day   date   not null,
  area  text   not null check (area in ('site', 'acces', 'entreprise', 'partenaire', 'equipe', 'api', 'robots')),
  route text   not null check (char_length(route) <= 120),
  kind  text   not null default 'view' check (kind in ('view', 'login', 'api')),
  hits  bigint not null default 0,
  primary key (day, area, route, kind)
);

alter table public.site_activity enable row level security;
revoke all on public.site_activity from anon, authenticated;
comment on table public.site_activity is 'Compteurs d''activité agrégés par jour (aucune donnée personnelle). Conservés 13 mois.';

-- Incrément atomique (appelé par le proxy et par recordLogin, jamais par le navigateur)
create or replace function public.activity_hit(p_area text, p_route text, p_kind text default 'view')
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.site_activity (day, area, route, kind, hits)
  values ((now() at time zone 'Europe/Paris')::date, p_area, left(p_route, 120), p_kind, 1)
  on conflict (day, area, route, kind) do update set hits = public.site_activity.hits + 1;
$$;
revoke execute on function public.activity_hit(text, text, text) from public, anon, authenticated;
grant execute on function public.activity_hit(text, text, text) to service_role;

-- Séries quotidiennes pour la console : activité du site + activité métier (comptages seulement)
create or replace function public.staff_activity_series(p_days int)
returns table (day date, metric text, n bigint)
language sql
stable
security definer
set search_path = ''
as $$
  with since as (select ((now() at time zone 'Europe/Paris')::date - greatest(1, least(p_days, 400)) + 1) as d)
  select a.day, 'view:' || a.area, sum(a.hits)::bigint from public.site_activity a, since where a.kind = 'view' and a.day >= since.d group by 1, 2
  union all
  select a.day, 'login', sum(a.hits)::bigint from public.site_activity a, since where a.kind = 'login' and a.day >= since.d group by 1
  union all
  select a.day, 'api', sum(a.hits)::bigint from public.site_activity a, since where a.kind = 'api' and a.day >= since.d group by 1
  union all
  select (o.created_at at time zone 'Europe/Paris')::date, case when o.kind = 'company' then 'org:company' else 'org:partner' end, count(*)
    from public.organizations o, since where o.created_at >= since.d group by 1, 2
  union all
  select (w.created_at at time zone 'Europe/Paris')::date, 'waitlist', count(*) from public.waitlist_requests w, since where w.created_at >= since.d group by 1
  union all
  select (e.at at time zone 'Europe/Paris')::date, 'security', count(*) from public.security_events e, since where e.at >= since.d group by 1
  union all
  select (b.created_at at time zone 'Europe/Paris')::date, 'bug', count(*) from public.bug_reports b, since where b.created_at >= since.d group by 1
  union all
  select (l.created_at at time zone 'Europe/Paris')::date, 'audit', count(*) from public.audit_logs l, since where l.created_at >= since.d group by 1
  union all
  select (al.created_at at time zone 'Europe/Paris')::date, 'alert', count(*) from public.alerts al, since where al.created_at >= since.d group by 1;
$$;
revoke execute on function public.staff_activity_series(int) from public, anon, authenticated;
grant execute on function public.staff_activity_series(int) to service_role;

-- Pages les plus consultées sur la période
create or replace function public.staff_activity_top(p_days int, p_limit int default 25)
returns table (area text, route text, hits bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select a.area, a.route, sum(a.hits)::bigint
  from public.site_activity a
  where a.kind = 'view' and a.day >= (now() at time zone 'Europe/Paris')::date - greatest(1, least(p_days, 400)) + 1
  group by 1, 2
  order by 3 desc
  limit least(p_limit, 100);
$$;
revoke execute on function public.staff_activity_top(int, int) from public, anon, authenticated;
grant execute on function public.staff_activity_top(int, int) to service_role;

-- Conservation : 13 mois
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'purge-site-activity';
    perform cron.schedule('purge-site-activity', '50 3 * * *', $c$delete from public.site_activity where day < (now() at time zone 'Europe/Paris')::date - 395$c$);
  end if;
end $$;
