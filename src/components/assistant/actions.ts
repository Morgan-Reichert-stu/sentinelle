"use server";

import { z } from "zod";
import { getSession } from "@/core/auth/session";
import { answer, type Answer } from "@/core/assistant/answer";

const Input = z.object({
  history: z.array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().max(2000) })).max(20),
  pathname: z.string().max(200),
});

/** Question à l'assistant : lecture seule, bornée à l'entreprise de la personne connectée. */
export async function askAssistant(input: z.infer<typeof Input>): Promise<Answer> {
  const session = await getSession();
  const { history, pathname } = Input.parse(input);
  try {
    return await answer({ organizationId: session.organization.id, memberId: session.member.id, fullName: session.member.fullName }, history, pathname);
  } catch {
    return { text: "Je n'arrive pas à répondre pour l'instant. Réessayez dans un instant.", links: [], suggestions: [], engine: "rules" };
  }
}
