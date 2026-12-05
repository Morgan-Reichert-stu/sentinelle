-- =============================================================================
-- 0007 — Un client destinataire d'un changement de RIB certifié peut lire ce
--        changement (et seulement ceux qui lui ont été diffusés).
-- =============================================================================
create policy "changements: clients destinataires" on public.certified_changes
  for select using (
    exists (
      select 1 from public.certified_change_receipts r
      where r.change_id = certified_changes.id and public.is_org_member(r.customer_org_id)
    )
  );
