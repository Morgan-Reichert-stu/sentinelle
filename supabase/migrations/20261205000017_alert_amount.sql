-- =============================================================================
-- 0017 — Montant en jeu d'une alerte : rend visible ce que Sentinelle a protégé
--   (« argent protégé » = alertes confirmées frauduleuses, ou annulées avant paiement).
--   Renseigné par l'orchestrateur à la création de l'alerte (montant du paiement,
--   de la facture, ou montant demandé dans le mail).
-- =============================================================================
alter table public.alerts add column amount_at_stake numeric(14, 2) check (amount_at_stake is null or amount_at_stake >= 0);

-- Reprise de l'existant : paiements, factures, puis montant cité dans l'analyse du mail
update public.alerts a set amount_at_stake = p.amount
  from public.payments p where a.entity_type = 'payment' and p.id = a.entity_id and a.amount_at_stake is null;

update public.alerts a set amount_at_stake = i.total_ttc
  from public.invoices i where a.entity_type = 'invoice' and i.id = a.entity_id and a.amount_at_stake is null and i.total_ttc > 0;

-- Montants écrits « 18 400 € » (espaces normaux, insécables ou fines)
update public.alerts a set amount_at_stake = sub.amount
  from (
    select s.investigation_id,
           max(regexp_replace((regexp_match(s.label, '(\d{1,3}(?:[\s  ]\d{3})+|\d+)[\s  ]?€'))[1], '\D', '', 'g')::numeric) as amount
    from public.investigation_steps s
    where s.label ~ '\d[\s  ]?€'
    group by s.investigation_id
  ) sub
  where a.investigation_id = sub.investigation_id and a.amount_at_stake is null and sub.amount is not null;

update public.alerts a
  set amount_at_stake = regexp_replace((regexp_match(a.title, '(\d{1,3}(?:[\s  ]\d{3})+|\d+)[\s  ]?€'))[1], '\D', '', 'g')::numeric
  where a.amount_at_stake is null and a.title ~ '\d[\s  ]?€';
