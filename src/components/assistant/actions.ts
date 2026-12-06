"use server";

import { z } from "zod";
import { answerQuestion, chronological, type Answer } from "@/core/assistant/answer";
import { getSession } from "@/core/auth/session";
import { createClient } from "@/lib/supabase/server";

/** Question posée depuis la console (la personne connectée, son entreprise). */
export async function askAssistant(question: string): Promise<Answer> {
  const session = await getSession();
  const q = z.string().max(500).parse(question);
  return answerQuestion({ organizationId: session.organization.id, memberId: session.member.id, fullName: session.member.fullName, role: session.member.role }, q, "console");
}

/** Historique récent de la personne (RLS : ses propres messages seulement). */
export async function assistantHistory() {
  const session = await getSession();
  const supabase = await createClient();
  const { data } = await supabase.from("assistant_messages").select("id, role, body, channel, created_at").eq("member_id", session.member.id).order("created_at", { ascending: false }).limit(20);
  return chronological(data ?? []);
}
