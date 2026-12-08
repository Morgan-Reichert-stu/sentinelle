"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/core/auth/session";
import { isLimited } from "@/core/security/rate-limit";
import { StaffError } from "@/core/staff/staff";
import { isUuid } from "@/core/staff/db";
import { customerReply, rateTicket } from "@/core/support/tickets";
import { fail, done, type ActionResult } from "@/lib/action-state";

/**
 * Actions du client sur ses demandes d'assistance. Accessibles à tout membre actif de l'entreprise
 * (y compris en lecture seule ou sanctionnée : contacter l'assistance doit toujours rester possible).
 * L'appartenance du ticket à l'entreprise est revérifiée dans src/core/support/tickets.ts.
 */
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function replySupport(_: ActionResult, form: FormData): Promise<ActionResult> {
  const session = await getSession();
  const id = str(form, "id");
  if (!isUuid(id)) return fail("Demande introuvable.");
  if (await isLimited("supportReplyUser", session.userId)) return fail("Beaucoup de messages en peu de temps : patientez quelques minutes.");
  try {
    await customerReply(session.organization.id, session.userId, id, String(form.get("body") ?? ""), null);
  } catch (e) {
    return fail(e instanceof StaffError ? e.message : "Le message n'a pas pu être envoyé. Réessayez dans un instant.");
  }
  revalidatePath(`/support/${id}`);
  revalidatePath("/support");
  return done("Message envoyé à l'équipe Sentinelle.");
}

export async function rateSupport(_: ActionResult, form: FormData): Promise<ActionResult> {
  const session = await getSession();
  const id = str(form, "id");
  if (!isUuid(id)) return fail("Demande introuvable.");
  try {
    await rateTicket(session.organization.id, id, Number(str(form, "score")), str(form, "comment"));
  } catch (e) {
    return fail(e instanceof StaffError ? e.message : "Votre avis n'a pas pu être enregistré.");
  }
  revalidatePath(`/support/${id}`);
  return done("Merci pour votre avis : il aide l'équipe à s'améliorer.");
}
