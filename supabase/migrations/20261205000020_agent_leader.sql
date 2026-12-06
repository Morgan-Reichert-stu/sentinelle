-- =============================================================================
-- 0020 — POOL D'AGENTS : agent chef d'orchestre (« leader »), outils d'analyse
--        existants déclarés comme outils d'agents, prise de tâche par enquête.
--   Additif uniquement. Rejouable : ON CONFLICT DO NOTHING / create or replace.
-- =============================================================================

-- 1. Le chef d'orchestre : prend en charge chaque événement, confie le tri à « triage »,
--    attend les spécialistes, puis passe la main au relecteur et à l'assistant.
--    Il ne propose aucune action (can_propose = false) et n'écrit que la trace.
insert into public.agents (code, name, role, model, handles, can_propose)
values ('leader', 'Chef d''orchestre',
        'Takes charge of each event, asks triage to sort it, waits for the specialists, then hands over to the reviewer and the assistant. Never decides and never proposes.',
        'SET_MODEL_ID', array['mail.received', 'payment.created', 'invoice.received', 'bank_account.added']::text[], false)
on conflict do nothing;

-- 2. Les 9 outils d'analyse déjà en place (src/ai/tools) deviennent des outils d'agents :
--    chaque appel est tracé dans agent_tool_calls et refusé s'il n'est pas autorisé.
--    Tous en lecture seule : ils observent et renvoient des signaux.
insert into public.agent_tools (code, description, kind, reads, writes) values
  ('check_sender', 'Identify the sender: known counterparty, impersonated colleague, look-alike domain', 'read', array['emails', 'counterparties', 'contacts', 'organization_members']::text[], array[]::text[]),
  ('analyze_message', 'Read the message as untrusted data: urgency, secrecy, bank change, amount, IBANs', 'read', array['emails']::text[], array[]::text[]),
  ('check_domain', 'Domain age (RDAP) and look-alikes of known domains', 'read', array['counterparties', 'domain_watch']::text[], array[]::text[]),
  ('check_legal_notices', 'Legal notices (BODACC): insolvency, striking off, recent change', 'read', array['counterparties']::text[], array[]::text[]),
  ('check_network', 'Is the domain or IBAN certified by the partner in the Sentinelle network?', 'network', array['org_channels', 'org_relationships']::text[], array[]::text[]),
  ('check_reputation', 'Hashed identifiers against the shared threat base', 'read', array['reputation_entries']::text[], array[]::text[]),
  ('check_calendar', 'Is the claimed sender or the approver away?', 'read', array['calendar_events', 'organization_members']::text[], array[]::text[]),
  ('check_iban', 'IBAN checksum, country, recent change, verification, sharing with another counterparty', 'read', array['bank_accounts', 'counterparties']::text[], array[]::text[]),
  ('compare_profile', 'Amount and habits compared with the history of this counterparty', 'read', array['behavior_profiles', 'payments', 'bank_transactions']::text[], array[]::text[])
on conflict do nothing;

insert into public.agent_tool_grants (agent_code, tool_code) values
  -- chef d'orchestre
  ('leader', 'read_event'), ('leader', 'read_attack_library'), ('leader', 'read_knowledge'),
  ('leader', 'open_task'), ('leader', 'add_step'),
  -- analyste mail : les deux outils qui enrichissent la situation (ils passent en premier)
  ('email_analyst', 'check_sender'), ('email_analyst', 'analyze_message'),
  -- vérificateur d'identité
  ('identity_verifier', 'check_domain'), ('identity_verifier', 'check_legal_notices'),
  ('identity_verifier', 'check_network'), ('identity_verifier', 'check_reputation'),
  -- gardien des paiements
  ('payment_guard', 'check_calendar'), ('payment_guard', 'check_iban'), ('payment_guard', 'compare_profile')
on conflict do nothing;

-- 3. Prise de tâche limitée à UNE enquête : le worker qui conduit une analyse ne prend que
--    ses propres tâches (la situation partagée est en mémoire dans ce worker).
--    Même logique que claim_agent_task, y compris le passage à « dead » (échec = fermé).
create or replace function public.claim_agent_task_in(
  p_worker text, p_investigation uuid, p_lease interval default interval '2 minutes'
) returns setof public.agent_tasks
language sql security definer set search_path = public
as $$
  update public.agent_tasks d
     set status = 'dead', locked_by = null, locked_until = null, finished_at = now(),
         last_error = coalesce(d.last_error, 'Bail expiré au dernier essai (worker arrêté)')
   where d.status = 'running' and d.locked_until < now() and d.attempts >= d.max_attempts
     and d.investigation_id = p_investigation;

  update public.agent_tasks t
     set status = 'running', locked_by = p_worker, locked_until = now() + p_lease,
         attempts = t.attempts + 1, started_at = coalesce(t.started_at, now())
   where t.id = (
     select c.id from public.agent_tasks c
      where c.investigation_id = p_investigation
        and c.attempts < c.max_attempts
        and ( (c.status = 'queued'  and c.run_after <= now())
           or (c.status = 'running' and c.locked_until < now()) )
      order by c.priority desc, c.created_at
      for update skip locked
      limit 1 )
  returning t.*;
$$;
revoke all on function public.claim_agent_task_in(text, uuid, interval) from public, anon, authenticated;
grant execute on function public.claim_agent_task_in(text, uuid, interval) to service_role;
