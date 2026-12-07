import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { audit } from "@/core/audit/log";
import { hashToken } from "./identity";

/** Invitation encore valide pour un jeton donné (sans exposer d'autres données). */
export async function invitationByToken(token: string) {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return null;
  const { data } = await createAdminClient()
    .from("network_invitations")
    .select("id, inviter_org_id, counterparty_id, company_name, email, siren, message, status, expires_at, organizations!network_invitations_inviter_org_id_fkey(name, certification_level, slug)")
    .eq("token_hash", hashToken(token))
    .maybeSingle();
  if (!data) return null;
  const expired = new Date(data.expires_at) < new Date() || data.status === "expired" || data.status === "cancelled";
  return { ...data, inviter: data.organizations, expired, joined: data.status === "joined" };
}

/** Première ouverture du lien : statut « ouverte » (pour le suivi côté invitant). */
export async function markInvitationOpened(id: string) {
  await createAdminClient().from("network_invitations").update({ status: "opened" }).eq("id", id).eq("status", "sent");
}

/**
 * Accepte une invitation au nom de l'entreprise `joinedOrgId` :
 * crée la relation client ⇄ fournisseur et prévient l'invitant.
 *
 * Invitation SANS SIREN (fiche créée par un import comptable, tiers sans SIREN) : n'importe quelle entreprise
 * vérifiée qui contrôle la boîte mail du fournisseur pourrait l'accepter. La relation est donc créée « en attente »
 * et l'invitant confirme lui-même le nom et le SIREN de l'entreprise qui a rejoint avant qu'elle compte.
 */
export async function acceptInvitation(token: string, joinedOrgId: string, actorUserId: string): Promise<{ pending: boolean }> {
  const inv = await invitationByToken(token);
  if (!inv || inv.expired || inv.joined) throw new Error("Invitation invalide ou expirée.");
  if (inv.inviter_org_id === joinedOrgId) throw new Error("Vous ne pouvez pas accepter votre propre invitation.");

  const db = createAdminClient();
  // L'invitation vise UNE entreprise (SIREN de la fiche du tiers) : seule cette entreprise, vérifiée au
  // registre, peut l'accepter. Sinon, une boîte mail piratée suffirait à se faire passer pour le fournisseur.
  const { data: me } = await db.from("organizations").select("name, siren, registry_verified").eq("id", joinedOrgId).single();
  if (inv.siren && (!me?.siren || me.siren !== inv.siren)) {
    await audit({ organizationId: joinedOrgId, actorUserId, action: "network.invitation_siren_mismatch", entityType: "organization", entityId: inv.inviter_org_id });
    throw new Error("Cette invitation est destinée à une autre entreprise (SIREN différent).");
  }
  if (!me?.registry_verified) throw new Error("Vérifiez d'abord votre entreprise au registre (Mon entreprise > Certification), puis rouvrez l'invitation.");
  const pending = !inv.siren;

  const { data: existing } = await db.from("org_relationships").select("id, status").eq("customer_org_id", inv.inviter_org_id).eq("supplier_org_id", joinedOrgId).maybeSingle();
  let relationshipId = existing?.id ?? null;
  if (!existing || existing.status !== "active") {
    const { data: rel } = await db
      .from("org_relationships")
      .upsert(
        {
          customer_org_id: inv.inviter_org_id,
          supplier_org_id: joinedOrgId,
          customer_counterparty_id: inv.counterparty_id,
          status: pending ? "pending" : "active",
        },
        { onConflict: "customer_org_id,supplier_org_id" },
      )
      .select("id")
      .single();
    relationshipId = rel?.id ?? relationshipId;
  }
  await db.from("network_invitations").update({ status: "joined", joined_org_id: joinedOrgId }).eq("id", inv.id);

  const joinedName = me?.name ?? inv.company_name;
  await db.from("org_notifications").insert(
    pending && relationshipId && existing?.status !== "active"
      ? {
          organization_id: inv.inviter_org_id,
          kind: "invitation",
          title: `${joinedName} a accepté votre invitation : confirmez que c'est bien votre fournisseur`,
          body: `Votre fiche « ${inv.company_name} » n'avait pas de SIREN. Vérifiez le nom et le SIREN de l'entreprise qui a rejoint (${me?.siren ?? "SIREN inconnu"}) avant de lui faire confiance.`,
          link: `/rejoindre/relation/${relationshipId}`,
        }
      : {
          organization_id: inv.inviter_org_id,
          kind: "invitation",
          title: `${joinedName} a rejoint le Réseau Sentinelle`,
          body: "Ses mails et coordonnées bancaires seront vérifiés automatiquement dès qu'ils seront certifiés.",
          link: "/partenaires?n=member",
        },
  );
  await audit({
    organizationId: joinedOrgId,
    actorUserId,
    action: pending ? "network.invitation_accepted_pending" : "network.invitation_accepted",
    entityType: "organization",
    entityId: inv.inviter_org_id,
  });
  return { pending };
}

/** Relation en attente de confirmation, vue par l'invitant (client). */
export async function pendingRelationship(relationshipId: string, customerOrgId: string) {
  const db = createAdminClient();
  const { data: rel } = await db
    .from("org_relationships")
    .select("id, status, supplier_org_id, customer_counterparty_id")
    .eq("id", relationshipId)
    .eq("customer_org_id", customerOrgId)
    .maybeSingle();
  if (!rel) return null;
  const [{ data: supplier }, { data: cp }] = await Promise.all([
    db.from("organizations").select("name, siren, certification_level, address").eq("id", rel.supplier_org_id).single(),
    rel.customer_counterparty_id
      ? db.from("counterparties").select("name, siren").eq("id", rel.customer_counterparty_id).eq("organization_id", customerOrgId).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  return { id: rel.id, status: rel.status, supplier, counterparty: cp };
}

/** L'invitant confirme (relation active, SIREN recopié sur sa fiche) ou refuse (relation retirée). */
export async function decidePendingRelationship(relationshipId: string, customerOrgId: string, actorUserId: string, decision: "confirm" | "refuse") {
  const db = createAdminClient();
  const { data: rel } = await db
    .from("org_relationships")
    .update({ status: decision === "confirm" ? "active" : "removed" })
    .eq("id", relationshipId)
    .eq("customer_org_id", customerOrgId)
    .eq("status", "pending")
    .select("supplier_org_id, customer_counterparty_id")
    .maybeSingle();
  if (!rel) return { error: "Cette demande a déjà été traitée." } as const;
  if (decision === "confirm" && rel.customer_counterparty_id) {
    const { data: supplier } = await db.from("organizations").select("siren").eq("id", rel.supplier_org_id).single();
    if (supplier?.siren) {
      await db.from("counterparties").update({ siren: supplier.siren }).eq("id", rel.customer_counterparty_id).eq("organization_id", customerOrgId).is("siren", null);
    }
  }
  await audit({
    organizationId: customerOrgId,
    actorUserId,
    action: decision === "confirm" ? "network.relationship_confirmed" : "network.relationship_refused",
    entityType: "organization",
    entityId: rel.supplier_org_id,
  });
  return { ok: decision } as const;
}
