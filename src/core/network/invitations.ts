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
 */
export async function acceptInvitation(token: string, joinedOrgId: string, actorUserId: string) {
  const inv = await invitationByToken(token);
  if (!inv || inv.expired || inv.joined) throw new Error("Invitation invalide ou expirée.");
  if (inv.inviter_org_id === joinedOrgId) throw new Error("Vous ne pouvez pas accepter votre propre invitation.");

  const db = createAdminClient();
  await db.from("org_relationships").upsert(
    {
      customer_org_id: inv.inviter_org_id,
      supplier_org_id: joinedOrgId,
      customer_counterparty_id: inv.counterparty_id,
      status: "active",
    },
    { onConflict: "customer_org_id,supplier_org_id" },
  );
  await db.from("network_invitations").update({ status: "joined", joined_org_id: joinedOrgId }).eq("id", inv.id);

  const { data: joined } = await db.from("organizations").select("name").eq("id", joinedOrgId).single();
  await db.from("org_notifications").insert({
    organization_id: inv.inviter_org_id,
    kind: "invitation",
    title: `${joined?.name ?? inv.company_name} a rejoint le Réseau Sentinelle`,
    body: "Ses mails et coordonnées bancaires seront vérifiés automatiquement dès qu'ils seront certifiés.",
    link: "/partenaires?n=member",
  });
  await audit({
    organizationId: joinedOrgId,
    actorUserId,
    action: "network.invitation_accepted",
    entityType: "organization",
    entityId: inv.inviter_org_id,
  });
}
