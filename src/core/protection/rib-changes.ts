import "server-only";
import { audit } from "@/core/audit/log";
import { channelHash } from "@/core/network/identity";
import { recomputeLevel } from "@/core/network/registry";
import { createAdminClient } from "@/lib/supabase/admin";
import { isValidIban, maskIban, normalizeIban } from "@/lib/iban";

/**
 * CHANGEMENT DE RIB CERTIFIÉ
 * Le fournisseur déclare UNE fois son nouvel IBAN (prouvé par sa banque) ;
 * tous ses clients reliés sont prévenus par un canal sûr et peuvent mettre à
 * jour leur fiche en un clic. Un faux « changement de RIB » par mail devient
 * alors immédiatement suspect : il ne correspond à aucun changement certifié.
 *
 * Garde-fou : seul le niveau de certification le plus élevé (identité, domaine, IBAN et
 * dirigeant prouvés) peut diffuser un changement. Sinon, quiconque revendique en premier le
 * SIREN d'un fournisseur pourrait envoyer un faux RIB « certifié » à tous ses clients.
 * Le niveau est recalculé à partir des preuves, à la publication ET quand le client applique.
 */
export const PUBLISH_LEVEL = 4;
export async function publishIbanChange(input: { organizationId: string; userId: string; iban: string; bank?: string }) {
  const iban = normalizeIban(input.iban);
  if (!isValidIban(iban)) throw new Error("IBAN invalide (clé de contrôle incorrecte).");
  if ((await recomputeLevel(input.organizationId)) < PUBLISH_LEVEL)
    throw new Error(`Terminez d'abord votre certification : seul le niveau ${PUBLISH_LEVEL} (identité, domaine, IBAN et dirigeant vérifiés) peut diffuser un changement de RIB à ses clients.`);
  const db = createAdminClient();

  const { data: current } = await db.from("org_channels").select("id, value").eq("organization_id", input.organizationId).eq("kind", "iban").eq("status", "verified");
  if ((current ?? []).some((c) => c.value === iban)) throw new Error("Cet IBAN est déjà votre IBAN certifié.");

  // Nouveau canal certifié (preuve bancaire : simulée en démo), anciens IBAN révoqués
  const { error: chErr } = await db.from("org_channels").upsert(
    {
      organization_id: input.organizationId,
      kind: "iban",
      value: iban,
      value_hash: channelHash("iban", iban),
      label: input.bank ?? null,
      status: "verified",
      proof: "open_banking",
      verified_at: new Date().toISOString(),
    },
    { onConflict: "organization_id,kind,value_hash" },
  );
  if (chErr) throw new Error(chErr.message);
  const old = current?.[0]?.value ?? null;
  if (current?.length) await db.from("org_channels").update({ status: "revoked" }).in("id", current.map((c) => c.id));

  const { data: change } = await db
    .from("certified_changes")
    .insert({ organization_id: input.organizationId, old_iban: old, new_iban: iban, new_bank: input.bank ?? null, created_by: input.userId })
    .select("id")
    .single();
  if (!change) throw new Error("Publication impossible.");

  // Diffusion à tous les clients reliés
  const [{ data: rels }, { data: me }] = await Promise.all([
    db.from("org_relationships").select("customer_org_id, customer_counterparty_id").eq("supplier_org_id", input.organizationId).eq("status", "active"),
    db.from("organizations").select("name").eq("id", input.organizationId).single(),
  ]);
  for (const r of rels ?? []) {
    await db.from("certified_change_receipts").insert({ change_id: change.id, customer_org_id: r.customer_org_id, customer_counterparty_id: r.customer_counterparty_id });
    await db.from("org_notifications").insert({
      organization_id: r.customer_org_id,
      kind: "relationship",
      title: `${me?.name ?? "Un fournisseur"} a changé de coordonnées bancaires (changement certifié)`,
      body: `Nouvel IBAN ${maskIban(iban)}${input.bank ? ` (${input.bank})` : ""}, prouvé par la banque. Mettez à jour votre fiche en un clic.`,
      link: "/a-traiter",
    });
  }
  await audit({ organizationId: input.organizationId, actorUserId: input.userId, action: "network.certified_iban_change_published", metadata: { clients_notified: rels?.length ?? 0 } });
  return { notified: rels?.length ?? 0 };
}

/** Côté client : appliquer le changement certifié à sa fiche fournisseur. */
export async function applyIbanChange(input: { organizationId: string; userId: string; receiptId: string }) {
  const db = createAdminClient();
  const { data: rec } = await db.from("certified_change_receipts").select("*, certified_changes(organization_id, new_iban, new_bank)").eq("id", input.receiptId).eq("customer_org_id", input.organizationId).single();
  if (!rec || rec.status !== "pending") throw new Error("Changement introuvable ou déjà traité.");
  const change = rec.certified_changes as { organization_id: string; new_iban: string; new_bank: string | null } | null;
  if (!change || !rec.customer_counterparty_id) throw new Error("Fiche fournisseur introuvable.");
  if ((await recomputeLevel(change.organization_id)) < PUBLISH_LEVEL)
    throw new Error(`Ce fournisseur n'est plus au niveau de certification ${PUBLISH_LEVEL} : le changement ne peut pas être appliqué. Vérifiez par un contre-appel au numéro connu.`);

  await db.from("bank_accounts").update({ is_active: false }).eq("counterparty_id", rec.customer_counterparty_id).eq("is_active", true);
  const { data: existing } = await db.from("bank_accounts").select("id").eq("counterparty_id", rec.customer_counterparty_id).eq("iban", change.new_iban).maybeSingle();
  if (existing) {
    await db.from("bank_accounts").update({ is_active: true, verification: "partner_confirmed", verified_at: new Date().toISOString() }).eq("id", existing.id);
  } else {
    await db.from("bank_accounts").insert({
      organization_id: input.organizationId,
      counterparty_id: rec.customer_counterparty_id,
      iban: change.new_iban,
      bank_name: change.new_bank,
      verification: "partner_confirmed",
      verified_at: new Date().toISOString(),
      source: "connector",
    });
  }
  await db.from("certified_change_receipts").update({ status: "applied", applied_by: input.userId, applied_at: new Date().toISOString() }).eq("id", input.receiptId);
  await audit({ organizationId: input.organizationId, actorUserId: input.userId, action: "network.certified_iban_change_applied", entityType: "counterparty", entityId: rec.customer_counterparty_id });
}
