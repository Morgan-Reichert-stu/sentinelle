"use server";

import { z } from "zod";
import { getSession } from "@/core/auth/session";
import { audit } from "@/core/audit/log";
import { quickCheck, type QuickResult } from "@/core/verify/quick-check";

export type VerifyState = { result?: QuickResult; error?: string; query?: string } | undefined;

/** Vérification éclair d'un identifiant (lecture seule). */
export async function verifyIdentifier(_: VerifyState, form: FormData): Promise<VerifyState> {
  const session = await getSession();
  const q = z.string().trim().min(3, "Collez un IBAN, une adresse mail, un numéro ou un site.").max(200).safeParse(form.get("q"));
  if (!q.success) return { error: q.error.issues[0].message };
  const r = await quickCheck(session.organization.id, q.data);
  if ("error" in r) return { error: r.error, query: q.data };
  // Trace sans la valeur vérifiée (minimisation)
  await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: "verify.quick_check", metadata: { kind: r.kind, verdict: r.verdict } });
  return { result: r, query: q.data };
}
