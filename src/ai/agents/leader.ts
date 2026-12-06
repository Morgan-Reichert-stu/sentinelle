import "server-only";
import { runAgentLoop } from "@/ai/core/agent-loop";
import { getClaude } from "@/ai/core/llm";
import { agentPrompt } from "@/ai/prompts";
import { grantedSkills } from "@/ai/skills";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * CHEF D'ORCHESTRE — après la création d'une alerte à risque élevé ou critique, Claude décide
 * s'il faut prévenir quelqu'un EN PLUS des destinataires déjà alertés (dirigeant imité, valideur,
 * responsable d'un absent). Deux actions au plus, membres de l'entreprise uniquement, textes fixes.
 * Il ne reçoit que les codes des règles déclenchées, jamais le contenu du message.
 * Sans clé Anthropic : rien (le routage et les appels par règles ont déjà eu lieu).
 */
export async function leaderEscalation(input: {
  organizationId: string;
  alertId: string;
  investigationId: string | null;
  level: string;
  kind: string;
  riskCodes: string[];
  alreadyNotified: string[];
  impersonatedMemberId: string | null;
}) {
  if (!getClaude() || (input.level !== "high" && input.level !== "critical")) return null;
  const skills = (await grantedSkills("leader")).filter((s) => ["list_team", "notify_member", "call_member", "search_company_context"].includes(s.name));
  if (!skills.some((s) => s.kind === "act")) return null;
  const res = await runAgentLoop({
    system: agentPrompt("leader"),
    messages: [
      {
        role: "user",
        content:
          `Une alerte vient d'être créée par les règles.\n` +
          `alert_id : ${input.alertId}\nNiveau : ${input.level}\nType de situation : ${input.kind}\n` +
          `Règles déclenchées : ${input.riskCodes.join(", ") || "aucune"}\n` +
          `Membres déjà prévenus (member_id) : ${input.alreadyNotified.join(", ") || "aucun"}\n` +
          `Membre dont l'identité semble usurpée (member_id) : ${input.impersonatedMemberId ?? "aucun"}\n` +
          `Décide s'il faut prévenir quelqu'un d'autre, fais-le avec tes outils si oui, puis conclus en une phrase.`,
      },
    ],
    skills,
    ctx: { organizationId: input.organizationId, agent: "leader", actor: null, alertId: input.alertId, actsLeft: 2 },
    maxTurns: 5,
  });
  if (!res) return null;
  const acts = res.calls.filter((c) => c.ok && (c.name === "notify_member" || c.name === "call_member") && (c.result as { done?: boolean })?.done);
  if (input.investigationId) {
    await createAdminClient().from("investigation_steps").insert({
      investigation_id: input.investigationId,
      organization_id: input.organizationId,
      agent: "leader",
      tool: "escalation",
      label: `Chef d'orchestre : ${acts.length ? `${acts.length} personne(s) prévenue(s) en plus` : "personne d'autre à prévenir"}. ${res.text.slice(0, 240)}`,
      outcome: "info",
      weight: 0,
      detail: { acts: acts.map((a) => ({ skill: a.name, member: (a.result as { member?: string }).member ?? null })) },
    });
  }
  return { acts: acts.length, text: res.text };
}
