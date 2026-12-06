import "server-only";
import { z } from "zod";
import { CHARTER } from "@/ai/prompts";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { AI_MODEL, getClaude, LLM_DEFAULTS } from "@/ai/core/llm";
import type { AiContext } from "@/ai/core/context";
import type { RuleSet } from "@/ai/rules/engine";
import { computeRisk } from "@/ai/scoring";
import { TOOLS } from "@/ai/tools";
import type { Finding, Situation } from "@/ai/types";

/**
 * AGENT ENQUÊTEUR
 * 1. Enchaîne les outils applicables (chaque constat est remonté en direct).
 * 2. Le moteur de règles pondère les signaux ; la formule calcule le score.
 * 3. Claude rédige l'explication et l'action recommandée — sans pouvoir
 *    modifier le score. Sans clé API : textes générés par modèle.
 */
export async function investigate(
  ctx: { ai: AiContext; rules: RuleSet; situation: Situation },
  onFinding: (f: Finding) => Promise<void>,
) {
  const findings: Finding[] = [];
  for (const tool of TOOLS) {
    if (!tool.appliesTo(ctx.situation)) continue;
    let signals;
    try {
      signals = await tool.run(ctx);
    } catch (e) {
      console.error(`[investigator] outil ${tool.name} en échec`, e);
      signals = [{ code: `${tool.name}.error`, outcome: "info" as const, label: `${tool.label} : vérification indisponible` }];
    }
    for (const s of signals) {
      const f = ctx.rules.evaluate(tool.name, s);
      findings.push(f);
      await onFinding(f);
    }
  }

  const risk = computeRisk(findings);
  const callback = await pickCallbackContact(ctx);
  const explanation = (await explainWithClaude(ctx.situation, findings, risk, callback)) ?? explainWithTemplate(ctx.situation, findings, risk, callback);
  return { findings, risk, callback, ...explanation };
}

/** Qui rappeler ? Toujours un numéro DÉJÀ connu, jamais celui du message. */
export async function pickCallbackContact({ ai, situation }: { ai: AiContext; situation: Situation }) {
  const cp = situation.counterparty;
  if (cp) {
    const contacts = (await ai.contactsOf(cp.id)).filter((c) => c.phone);
    const named = situation.email ? contacts.find((c) => situation.email!.from_name?.includes(c.full_name)) : undefined;
    return { contact: named ?? contacts.find((c) => c.is_verified) ?? contacts[0] ?? null, member: null };
  }
  if (situation.claimedMember?.phone) return { contact: null, member: situation.claimedMember };
  return { contact: null, member: null };
}

export type Callback = Awaited<ReturnType<typeof pickCallbackContact>>;
type Risk = ReturnType<typeof computeRisk>;

const ExplanationSchema = z.object({
  summary: z.string().describe("2 phrases maximum, en français simple, sans jargon, qui expliquent ce qui cloche"),
  recommendation: z.string().describe("1 phrase : l'action concrète à faire maintenant"),
});

export async function explainWithClaude(situation: Situation, findings: Finding[], risk: Risk, cb: Callback, context: { title: string; body: string }[] = []) {
  const claude = getClaude();
  if (!claude) return null;
  const facts = findings.filter((f) => f.outcome !== "info").map((f) => `- [${f.outcome === "risk" ? "ALERTE" : "OK"}] ${f.label}`).join("\n");
  const who = cb.contact ? `${cb.contact.full_name} au ${cb.contact.phone}` : cb.member ? `${cb.member.full_name} au ${cb.member.phone}` : null;
  try {
    const res = await claude.beta.messages.parse({
      model: AI_MODEL,
      max_tokens: 4000,
      ...LLM_DEFAULTS,
      output_config: { effort: "low", format: betaZodOutputFormat(ExplanationSchema) },
      system:
        CHARTER + "\n\n" +
        "Tu es le conseiller cybersécurité d'une PME française. Tu expliques à un dirigeant ou une comptable, non technicien, " +
        "pourquoi une situation est suspecte et quoi faire. Ton ton est calme, clair, factuel. Tu ne changes jamais le niveau de risque fourni. " +
        "Si un contre-appel est possible, recommande d'appeler le numéro DÉJÀ ENREGISTRÉ fourni, jamais un numéro du message.",
      messages: [
        {
          role: "user",
          content:
            `Situation : ${situation.title}\nNiveau de risque calculé : ${risk.level} (${risk.score}/100)\n` +
            `Constats des vérifications :\n${facts}\n` +
            (who ? `Contact de confiance pour un contre-appel : ${who}\n` : "") +
            // Repères de l'entreprise (fiches vérifiées, jamais le contenu du mail) : pour adapter le conseil, pas pour changer le risque
            (context.length ? `Repères sur l'entreprise (vérifiés) :\n${context.map((c) => `- ${c.title} : ${c.body.slice(0, 400)}`).join("\n")}\n` : "") +
            `Rédige le résumé et la recommandation.`,
        },
      ],
    });
    if (res.stop_reason === "refusal" || !res.parsed_output) return null;
    return {
      summary: res.parsed_output.summary,
      recommendation: res.parsed_output.recommendation,
      engine: "llm" as const,
      usage: { input: res.usage?.input_tokens ?? 0, output: res.usage?.output_tokens ?? 0 },
    };
  } catch (e) {
    console.error("[investigator] explication Claude indisponible :", (e as Error).message);
    return null;
  }
}

export function explainWithTemplate(situation: Situation, findings: Finding[], risk: Risk, cb: Callback) {
  const risks = findings.filter((f) => f.outcome === "risk").sort((a, b) => b.weight - a.weight);
  const has = (code: string) => risks.some((f) => f.code === code);
  const phone = cb.contact ? `${cb.contact.full_name} au numéro enregistré (${cb.contact.phone})` : cb.member ? `${cb.member.full_name} sur son numéro habituel (${cb.member.phone})` : null;

  if (risk.level === "none" || risk.level === "low") {
    return {
      summary: risks.length
        ? `Situation habituelle. Point mineur relevé : ${risks[0].label.toLowerCase()}.`
        : "Situation habituelle : expéditeur, coordonnées et montants cohérents avec l'historique.",
      recommendation: "Aucune action nécessaire.",
      engine: "template" as const,
    };
  }

  // Minuscule en début de phrase, sauf pour un sigle (IBAN, SPF…)
  const lower = (t: string) => (/^[A-ZÀ-Ý]{2}/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1));
  const summary = `${situation.title} : ${risks.slice(0, 3).map((f) => lower(f.label)).join(" ; ")}.`;
  let recommendation = "Ne donnez pas suite avant d'avoir vérifié la demande auprès de l'interlocuteur par un autre canal.";
  if (has("message.credential_request")) recommendation = "Ne cliquez pas sur le lien et ne saisissez aucun identifiant. Supprimez ce message.";
  else if (has("identity.member_impersonation") || has("calendar.claimed_sender_absent"))
    recommendation = `Ne faites aucun virement. ${phone ? `Appelez ${phone}` : "Contactez la personne par son canal habituel"} pour confirmer, puis signalez ce mail.`;
  else if (has("message.bank_change_request") || has("iban.mentioned_unknown") || has("iban.changed_recently") || has("iban.unverified"))
    recommendation = `N'utilisez pas ces coordonnées bancaires. ${phone ? `Appelez ${phone}` : "Appelez le fournisseur au numéro déjà connu"} pour confirmer tout changement de RIB.`;
  return { summary, recommendation, engine: "template" as const };
}

