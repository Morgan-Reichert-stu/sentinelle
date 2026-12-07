import "server-only";
import { audit } from "@/core/audit/log";
import { staffDb } from "./db";
import { logStaff, StaffError, type Staff } from "./staff";
import { SANCTION_LABELS, type SanctionKind } from "./permissions";

/**
 * SANCTIONS D'UNE ENTREPRISE (posées par l'équipe Sentinelle).
 * Effets (à brancher : voir sanctionGuard et le rapport d'intégration) :
 *  - warning            : bandeau d'avertissement dans la console, rien n'est bloqué ;
 *  - network_restricted : plus de demandes de confirmation ni de signalements à la base de menaces ;
 *  - suspended          : lecture seule (aucune écriture, aucune action serveur) ;
 *  - banned             : plus d'accès du tout (console, API, badge).
 */
const SEVERITY: Record<SanctionKind, number> = { warning: 1, network_restricted: 2, suspended: 3, banned: 4 };

export type Sanction = {
  id: string;
  organization_id: string;
  kind: SanctionKind;
  reason: string;
  created_by: string | null;
  created_at: string;
  expires_at: string | null;
  lifted_at: string | null;
  lifted_by: string | null;
};

/** Sanction active la plus grave (non levée, non expirée), ou null. */
export async function activeSanction(orgId: string): Promise<Sanction | null> {
  const { data } = await staffDb()
    .from("org_sanctions")
    .select("*")
    .eq("organization_id", orgId)
    .is("lifted_at", null)
    .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`)
    .limit(20);
  const list = (data ?? []) as Sanction[];
  return list.sort((a, b) => SEVERITY[b.kind] - SEVERITY[a.kind])[0] ?? null;
}

/**
 * Garde à placer dans les actions des entreprises. Renvoie un message en français si l'action est interdite.
 *  - "network" : demandes de confirmation, signalements (bloqué dès network_restricted)
 *  - "write"   : toute écriture (bloqué dès suspended)
 *  - "access"  : tout accès (bloqué si banned)
 */
export async function sanctionGuard(orgId: string, capability: "network" | "write" | "access"): Promise<string | null> {
  const s = await activeSanction(orgId);
  if (!s) return null;
  const level = SEVERITY[s.kind];
  if (s.kind === "banned") return "L'accès de votre entreprise à Sentinelle est fermé. Contactez l'équipe Sentinelle.";
  if (capability === "write" && level >= SEVERITY.suspended)
    return "Votre espace est suspendu : il reste consultable, mais aucune modification n'est possible. Contactez l'équipe Sentinelle.";
  if (capability === "network" && level >= SEVERITY.network_restricted)
    return "Les échanges avec le réseau (demandes de confirmation, signalements) sont suspendus pour votre entreprise. Contactez l'équipe Sentinelle.";
  return null;
}

async function notifyOrg(orgId: string, title: string, body: string) {
  // org_notifications est visible des membres de l'entreprise (« À traiter ») ; le texte ne cite jamais l'agent
  const { error } = await staffDb().from("org_notifications").insert({ organization_id: orgId, kind: "info", title, body, link: null });
  if (error) console.error("[sanctions] notification impossible", error.message);
}

export async function applySanction(
  staff: Staff,
  input: { organizationId: string; kind: SanctionKind; reason: string; expiresAt: string | null },
): Promise<Sanction> {
  const db = staffDb();
  const { data: org } = await db.from("organizations").select("id, name").eq("id", input.organizationId).maybeSingle();
  if (!org) throw new StaffError("Entreprise introuvable.");
  const before = await activeSanction(input.organizationId);
  const { data, error } = await db
    .from("org_sanctions")
    .insert({ organization_id: input.organizationId, kind: input.kind, reason: input.reason, created_by: staff.userId, expires_at: input.expiresAt })
    .select("*")
    .single();
  if (error || !data) throw new StaffError("La sanction n'a pas pu être enregistrée.");
  const s = data as Sanction;
  await logStaff("sanction.applied", { type: "organization", id: input.organizationId }, {
    sanction_id: s.id,
    before: before ? { kind: before.kind, id: before.id } : null,
    after: { kind: s.kind, expires_at: s.expires_at },
    reason: input.reason,
  }, staff.userId);
  await audit({
    organizationId: input.organizationId,
    action: "staff.sanction_applied",
    actorKind: "system",
    entityType: "org_sanction",
    entityId: s.id,
    metadata: { kind: s.kind, expires_at: s.expires_at },
  });
  const until = s.expires_at ? ` jusqu'au ${new Date(s.expires_at).toLocaleDateString("fr-FR")}` : "";
  await notifyOrg(input.organizationId, `Mesure de l'équipe Sentinelle : ${SANCTION_LABELS[s.kind].toLowerCase()}${until}`, `Motif : ${input.reason}\nPour toute question ou contestation, répondez à l'équipe Sentinelle.`);
  return s;
}

export async function liftSanction(staff: Staff, sanctionId: string, note: string): Promise<Sanction> {
  const db = staffDb();
  const { data: cur } = await db.from("org_sanctions").select("*").eq("id", sanctionId).maybeSingle();
  if (!cur) throw new StaffError("Sanction introuvable.");
  if (cur.lifted_at) throw new StaffError("Cette sanction est déjà levée.");
  const { data, error } = await db
    .from("org_sanctions")
    .update({ lifted_at: new Date().toISOString(), lifted_by: staff.userId })
    .eq("id", sanctionId)
    .is("lifted_at", null)
    .select("*")
    .single();
  if (error || !data) throw new StaffError("La sanction n'a pas pu être levée.");
  const s = data as Sanction;
  await logStaff("sanction.lifted", { type: "organization", id: s.organization_id }, {
    sanction_id: s.id,
    before: { kind: cur.kind, lifted_at: null },
    after: { kind: s.kind, lifted_at: s.lifted_at },
    note,
  }, staff.userId);
  await audit({ organizationId: s.organization_id, action: "staff.sanction_lifted", actorKind: "system", entityType: "org_sanction", entityId: s.id, metadata: { kind: s.kind } });
  await notifyOrg(s.organization_id, `Mesure levée : ${SANCTION_LABELS[s.kind].toLowerCase()}`, "L'équipe Sentinelle a levé cette mesure. Merci de votre compréhension.");
  return s;
}
