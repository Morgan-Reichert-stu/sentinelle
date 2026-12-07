"use server";

import { z } from "zod";
import { answerGuestRequest } from "@/core/network/guest-verification";
import { applyVerificationOutcome } from "@/core/network/outcome";
import { audit } from "@/core/audit/log";
import { limitByIp, TOO_MANY } from "@/core/security/rate-limit";

export type GuestAnswerState = { error?: string; done?: "confirmed" | "denied" };

const schema = z.object({
  token: z.string().regex(/^[A-Za-z0-9_-]{20,64}$/),
  verdict: z.enum(["confirmed", "denied"]),
  note: z.string().trim().max(500).optional(),
  ibanLast4: z.string().trim().max(4).optional(),
});

/**
 * Réponse PUBLIQUE (sans compte) à une demande de confirmation.
 * Le jeton fait office d'autorisation : 192 bits aléatoires, usage unique, 48 h.
 * Les effets chez le demandeur sont les mêmes que pour un membre du réseau.
 */
export async function answerGuest(_: GuestAnswerState, form: FormData): Promise<GuestAnswerState> {
  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "Réponse invalide." };
  const { token, verdict, note, ibanLast4 } = parsed.data;
  if (await limitByIp("guestConfirmIp")) return { error: TOO_MANY };

  const res = await answerGuestRequest(token, verdict, note ?? null, ibanLast4 ?? null);
  if (!res.ok) return { error: res.error };

  await applyVerificationOutcome(res.requestId);
  await audit({
    organizationId: res.requesterOrgId,
    actorKind: "system",
    action: `network.guest_verification_${verdict}`,
    entityType: "verification_request",
    entityId: res.requestId,
  });
  return { done: verdict };
}
