"use server";

import { z } from "zod";
import { getSession } from "@/core/auth/session";
import { audit } from "@/core/audit/log";
import { createLimiter } from "@/core/pool/rate-limit";
import { quickCheck, type QuickResult } from "@/core/verify/quick-check";

const perUser = createLimiter(15, 10 * 60_000);
const perOrg = createLimiter(60, 60 * 60_000);

export type VerifyState = { result?: QuickResult; error?: string; query?: string } | undefined;

/** Vérification éclair d'un identifiant (lecture seule). */
export async function verifyIdentifier(_: VerifyState, form: FormData): Promise<VerifyState> {
  const session = await getSession();
  const q = z.string().trim().min(3, "Collez un IBAN, une adresse mail, un numéro ou un site.").max(200).safeParse(form.get("q"));
  if (!q.success) return { error: q.error.issues[0].message };
  // Limite par personne et par entreprise : empêche de sonder la base (« mon IBAN est-il repéré ? »).
  if (perUser(session.userId) || perOrg(session.organization.id)) {
    await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: "verify.rate_limited" });
    return { error: "Trop de vérifications en peu de temps. Réessayez dans quelques minutes.", query: q.data };
  }
  const r = await quickCheck(session.organization.id, q.data);
  if ("error" in r) return { error: r.error, query: q.data };
  // Trace sans la valeur vérifiée (minimisation)
  await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: "verify.quick_check", metadata: { kind: r.kind, verdict: r.verdict } });
  return { result: r, query: q.data };
}
