import "server-only";
import { createHash, randomInt } from "node:crypto";
import { audit } from "@/core/audit/log";
import { createAdminClient } from "@/lib/supabase/admin";
import { currentDeviceHash } from "@/core/security/devices";
import { env } from "@/lib/env";
import type { Session } from "./session";
import { APPROVAL_ACTIONS, type ApprovalAction } from "./approval-actions";

/**
 * VALIDATION SUR LE TÉLÉPHONE (« number matching »)
 *  1. l'ordinateur demande une validation : on tire un code à 2 chiffres, affiché à l'écran ;
 *  2. le téléphone de la même personne (déjà connecté) affiche la demande ;
 *  3. la personne SAISIT le code vu à l'écran : 3 essais, 2 minutes ;
 *  4. l'action serveur vérifie et « consomme » la validation (une seule fois, même valeur).
 * Le code n'est jamais envoyé au téléphone : il faut avoir l'écran sous les yeux.
 */
const bind = (action: ApprovalAction, value: string) =>
  createHash("sha256").update(`${action}\u0000${APPROVAL_ACTIONS[action].normalize(value)}`).digest("hex");

/** Colonne `requester_device_hash` ajoutée par la migration 0027 (types générés à rafraîchir avec `pnpm db:types`). */
type DeviceBound = { requester_device_hash?: string | null };

/**
 * Hors démo, la réponse doit venir d'un AUTRE appareil que celui qui a demandé, et cet appareil doit être
 * le téléphone de confiance de la personne. Sinon, une session volée validerait seule ses propres demandes.
 * En démo (un seul écran), la validation depuis le même navigateur reste possible.
 */
async function phoneCheck(userId: string, requesterHash: string | null | undefined): Promise<string | null> {
  if (env.DEMO_MODE) return null;
  const here = await currentDeviceHash();
  if (!here) return "Appareil non reconnu : ouvrez cette page sur votre téléphone de confiance.";
  if (requesterHash && here === requesterHash) return "Validez depuis votre téléphone, pas depuis l'appareil qui a fait la demande.";
  const { data } = await createAdminClient().from("user_devices").select("id").eq("user_id", userId).eq("device_hash", here).eq("trusted_phone", true).is("revoked_at", null).maybeSingle();
  if (!data) return "Cet appareil n'est pas votre téléphone de confiance. Associez votre téléphone dans Réglages > Sécurité, puis validez depuis celui-ci.";
  return null;
}

const expireOld = (db: ReturnType<typeof createAdminClient>, userId: string) =>
  db.from("action_approvals").update({ status: "expired" }).eq("user_id", userId).eq("status", "pending").lt("expires_at", new Date().toISOString());

export async function startApproval(session: Session, action: ApprovalAction, value: string, device: string, agent: string) {
  const def = APPROVAL_ACTIONS[action];
  if (!value.trim()) return { error: "Complétez le formulaire avant de valider." } as const;
  const db = createAdminClient();
  await expireOld(db, session.userId);
  // Une seule demande en cours par personne : la nouvelle remplace l'ancienne
  await db.from("action_approvals").update({ status: "expired" }).eq("user_id", session.userId).eq("status", "pending");
  const code = String(randomInt(10, 100));
  // Empreinte de l'appareil qui DEMANDE : le téléphone qui valide devra être un autre appareil (hors démo)
  const requesterHash = await currentDeviceHash();
  const { data, error } = await db
    .from("action_approvals")
    .insert({
      organization_id: session.organization.id,
      user_id: session.userId,
      action,
      title: def.title,
      detail: def.show(value),
      binding_hash: bind(action, value),
      code,
      requester_device: device.slice(0, 64),
      requester_agent: agent.slice(0, 60),
      requester_device_hash: requesterHash,
    } as never)
    .select("id, expires_at")
    .single();
  if (error || !data) return { error: "Impossible de lancer la validation." } as const;
  return { id: data.id, code, expiresAt: data.expires_at } as const;
}

/** État vu par l'ordinateur qui attend. */
export async function approvalStatus(session: Session, id: string) {
  const db = createAdminClient();
  await expireOld(db, session.userId);
  const { data } = await db.from("action_approvals").select("status").eq("id", id).eq("user_id", session.userId).maybeSingle();
  return data?.status ?? "expired";
}

/** Demandes en attente, vues par le téléphone (sans le code). */
export async function pendingApprovals(session: Session) {
  const db = createAdminClient();
  await expireOld(db, session.userId);
  const { data } = await db
    .from("action_approvals")
    .select("id, title, detail, action, requester_device, requester_agent, created_at, expires_at, attempts")
    .eq("user_id", session.userId)
    .eq("status", "pending")
    .order("created_at", { ascending: false })
    .limit(3);
  return (data ?? []).map((a) => ({ ...a, hint: APPROVAL_ACTIONS[a.action as ApprovalAction]?.hint ?? "" }));
}

/** Réponse du téléphone : code saisi, ou « Ce n'est pas moi ». */
export async function answerApproval(session: Session, id: string, answer: { code: string } | { deny: true }) {
  const db = createAdminClient();
  await expireOld(db, session.userId);
  const { data: a } = await db.from("action_approvals").select("*").eq("id", id).eq("user_id", session.userId).maybeSingle();
  if (!a || a.status !== "pending") return { error: "Cette demande a expiré ou a déjà été traitée." } as const;
  const now = new Date().toISOString();
  const meta = { approvalId: a.id, action: a.action };

  if ("deny" in answer) {
    await db.from("action_approvals").update({ status: "denied", decided_at: now }).eq("id", id);
    await audit({ organizationId: a.organization_id, actorUserId: session.userId, action: "approval.denied_by_user", entityType: "action_approval", entityId: a.id, metadata: meta });
    return { status: "denied" } as const;
  }
  const wrongDevice = await phoneCheck(session.userId, (a as typeof a & DeviceBound).requester_device_hash);
  if (wrongDevice) return { status: "pending", error: wrongDevice } as const;
  if (answer.code.trim() === a.code) {
    await db.from("action_approvals").update({ status: "approved", decided_at: now }).eq("id", id);
    await audit({ organizationId: a.organization_id, actorUserId: session.userId, action: "approval.approved", entityType: "action_approval", entityId: a.id, metadata: meta });
    return { status: "approved" } as const;
  }
  const attempts = a.attempts + 1;
  if (attempts >= 3) {
    await db.from("action_approvals").update({ status: "denied", attempts, decided_at: now }).eq("id", id);
    await audit({ organizationId: a.organization_id, actorUserId: session.userId, action: "approval.too_many_attempts", entityType: "action_approval", entityId: a.id, metadata: meta });
    return { status: "denied", error: "Trois codes faux : la demande est annulée par sécurité." } as const;
  }
  await db.from("action_approvals").update({ attempts }).eq("id", id);
  return { status: "pending", error: `Ce n'est pas le code affiché à l'écran. Encore ${3 - attempts} essai${3 - attempts > 1 ? "s" : ""}.` } as const;
}

/**
 * À appeler au début d'une action serveur sensible. Renvoie un message d'erreur, ou null
 * si la validation est bonne (elle est alors consommée : utilisable une seule fois).
 */
export async function consumeApproval(session: Session, action: ApprovalAction, id: FormDataEntryValue | null, value: string): Promise<string | null> {
  // Action bancaire : connexion à double authentification exigée pour les rôles concernés
  const { requireStrongAuth } = await import("@/core/security/strong-auth");
  const weak = await requireStrongAuth(session);
  if (weak) return weak;
  if (typeof id !== "string" || !id) return "Validez cette action sur votre téléphone.";
  const db = createAdminClient();
  const { data, error } = await db
    .from("action_approvals")
    .update({ status: "consumed", consumed_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", session.userId)
    .eq("action", action)
    .eq("binding_hash", bind(action, value))
    .eq("status", "approved")
    .gt("expires_at", new Date(Date.now() - 60_000).toISOString()) // 1 min de marge après la validation
    .select("id")
    .maybeSingle();
  if (error || !data) return "Validation sur le téléphone absente, expirée ou faite pour une autre valeur. Recommencez.";
  return null;
}
