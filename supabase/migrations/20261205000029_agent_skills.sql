-- =============================================================================
-- 0029 — COMPÉTENCES DES AGENTS (outils appelés par Claude). Additif, rejouable.
-- Lecture : vérifier, consulter les alertes, le score, l'équipe.
-- Action  : prévenir ou appeler un MEMBRE de l'entreprise (jamais un tiers, jamais l'argent).
-- =============================================================================
insert into public.agent_tools (code, description, kind, reads, writes) values
  ('check_identifier',     'Vérifie un IBAN, une adresse mail, un numéro ou un domaine', 'read', '{counterparties,bank_accounts,reputation_entries}', '{}'),
  ('list_open_alerts',     'Alertes ouvertes de l''entreprise',                           'read', '{alerts,agent_proposals}', '{}'),
  ('get_alert',            'Détail d''une alerte (résumé, conseil, constats)',            'read', '{alerts,investigations,investigation_steps}', '{}'),
  ('get_protection_score', 'Score de résilience et prochaines actions',                   'read', '{organizations}', '{}'),
  ('list_team',            'Membres actifs (rôle, présence, joignable), sans numéro',     'read', '{organization_members,calendar_events}', '{}'),
  ('notify_member',        'Prévient un membre : notification + SMS/WhatsApp',            'network', '{organization_members}', '{org_notifications}'),
  ('call_member',          'Fait appeler un membre à propos d''une alerte ouverte',       'network', '{organization_members,alerts}', '{alert_calls}')
on conflict (code) do nothing;

insert into public.agent_tool_grants (agent_code, tool_code) values
  ('assistant', 'check_identifier'), ('assistant', 'list_open_alerts'), ('assistant', 'get_alert'),
  ('assistant', 'get_protection_score'), ('assistant', 'list_team'), ('assistant', 'notify_member'), ('assistant', 'call_member'),
  ('leader', 'list_team'), ('leader', 'notify_member'), ('leader', 'call_member')
on conflict do nothing;
