"use server";

import { z } from "zod";
import { answerDelegation } from "@/core/security/delegation";
import { limitByIp, TOO_MANY } from "@/core/security/rate-limit";

export type DelegationAnswer = { error?: string; done?: "accept" | "refuse" } | undefined;

const schema = z.object({ token: z.string().regex(/^[A-Za-z0-9_-]{20,64}$/), answer: z.enum(["accept", "refuse"]) });

/** Réponse du dirigeant, sans compte : le lien (192 bits aléatoires, usage unique, 7 jours) fait office d'autorisation. */
export async function answer(_: DelegationAnswer, form: FormData): Promise<DelegationAnswer> {
  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "Réponse invalide." };
  if (await limitByIp("delegationAnswerIp")) return { error: TOO_MANY };
  const r = await answerDelegation(parsed.data.token, parsed.data.answer);
  if ("error" in r) return { error: r.error };
  return { done: r.ok };
}
