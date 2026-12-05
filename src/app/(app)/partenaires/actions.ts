"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requirePermission } from "@/core/auth/session";
import { audit } from "@/core/audit/log";
import { env } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";

type State = { error?: string; ok?: string } | undefined;

/**
 * ATTESTATION DE VIGILANCE URSSAF d'un fournisseur (obligatoire au-delà de 5 000 € HT
 * de prestations, à renouveler tous les 6 mois). Chaque attestation porte un code de
 * sécurité vérifiable auprès de l'URSSAF.
 * Production : vérification du code sur le service officiel de l'URSSAF.
 * Démo : vérification simulée (code de 12 à 20 caractères ; un code commençant par « X » est refusé).
 */
const schema = z.object({ counterpartyId: z.uuid(), code: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{12,20}$/, "Le code de sécurité figure en bas de l'attestation (12 à 20 lettres et chiffres).") });

export async function verifyUrssaf(_: State, form: FormData): Promise<State> {
  const session = await requirePermission("finance.write");
  const parsed = schema.safeParse({ counterpartyId: form.get("counterpartyId"), code: String(form.get("code") ?? "").replace(/\s/g, "") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Code invalide." };
  if (!env.DEMO_MODE) return { error: "Vérification URSSAF non configurée." };
  const valid = !parsed.data.code.startsWith("X");
  const until = new Date(Date.now() + 180 * 86_400_000).toISOString().slice(0, 10);
  const db = createAdminClient();
  const { error } = await db
    .from("counterparties")
    .update({ urssaf_status: valid ? "valid" : "invalid", urssaf_checked_at: new Date().toISOString(), urssaf_valid_until: valid ? until : null })
    .eq("id", parsed.data.counterpartyId)
    .eq("organization_id", session.organization.id);
  if (error) return { error: "Mise à jour impossible." };
  await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: "counterparty.urssaf_checked", entityType: "counterparty", entityId: parsed.data.counterpartyId, metadata: { valid, simulated: true } });
  revalidatePath("/partenaires");
  return valid
    ? { ok: `Attestation authentique : fournisseur à jour de ses cotisations jusqu'au ${new Date(until).toLocaleDateString("fr-FR")}. (Vérification simulée en démo.)` }
    : { error: "L'URSSAF ne reconnaît pas ce code : l'attestation est peut-être falsifiée. (Vérification simulée en démo.)" };
}
