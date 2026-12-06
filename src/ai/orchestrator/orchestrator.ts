import "server-only";
import { notifyAlertOutOfBand } from "@/core/notify/out-of-band";
import { recordHoneypotHits } from "@/core/honeypots/hits";
import { callForAlert } from "@/core/voice/calls";
import { leaderEscalation } from "@/ai/agents/leader";
import { investigate } from "@/ai/agents/investigator";
import { alertDecision } from "@/ai/pool/plan";
import { runAgentPool } from "@/ai/pool/runner";
import { createAiContext, type AiContext } from "@/ai/core/context";
import { AI_MODEL, getClaude } from "@/ai/core/llm";
import { createAiStore } from "@/ai/core/store";
import { buildRuleSet } from "@/ai/rules/engine";
import { ALERT_THRESHOLD, LEVEL_LABELS } from "@/ai/scoring";
import { routeAlert } from "@/core/team/alert-routing";
import type { Situation } from "@/ai/types";
import { audit } from "@/core/audit/log";
import { env } from "@/lib/env";
import { eur } from "@/lib/format";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * ORCHESTRATEUR — reçoit un événement du bus et décide quoi analyser.
 *
 *  mail.received       -> enquête sur le mail
 *  payment.created     -> enquête sur le virement
 *  bank_account.added  -> enquête sur le nouvel IBAN
 *  (autres)            -> ignoré
 *
 * Chaque constat est écrit immédiatement en base : l'interface affiche
 * l'enquête en direct. L'IA ne bloque rien et ne modifie aucune donnée métier
 * (sauf le score affiché sur un virement) : elle alerte et recommande.
 */
export async function processEvent(eventId: string): Promise<void> {
  const { data: event } = await createAdminClient().from("events").select("*").eq("id", eventId).maybeSingle();
  if (!event) return;

  const ai = createAiContext(event.organization_id);
  const store = createAiStore(event.organization_id);
  const situation = await buildSituation(ai, event.type, event.payload as Record<string, string>);
  if (!situation) {
    await store.setEventStatus(event.id, "skipped");
    return;
  }

  await store.setEventStatus(event.id, "processing");
  const investigationId = await store.startInvestigation({
    eventId: event.id,
    entityType: situation.entityType,
    entityId: situation.entityId,
    model: getClaude() ? AI_MODEL : "règles (hors ligne)",
  });

  try {
    const rules = buildRuleSet(await ai.ruleOverrides());
    const pause = () => (env.INVESTIGATION_STEP_DELAY_MS ? new Promise((r) => setTimeout(r, env.INVESTIGATION_STEP_DELAY_MS)) : Promise.resolve());
    // Pool d'agents (AGENT_POOL=true) ou enquêteur classique : même résultat, même trace visible
    const result = env.AGENT_POOL
      ? await runAgentPool({
          organizationId: event.organization_id,
          eventId: event.id,
          investigationId,
          ai,
          rules,
          situation,
          model: getClaude() ? AI_MODEL : "règles (hors ligne)",
          writeStep: async (agent, runId, finding) => {
            await store.addStep(investigationId, agent, finding, runId);
            await pause();
          },
          options: { taskDelayMs: Math.round(env.INVESTIGATION_STEP_DELAY_MS / 2) },
        })
      : {
          ...(await investigate({ ai, rules, situation }, async (finding) => {
            await store.addStep(investigationId, "investigator", finding);
            await pause();
          })),
          attackTypeId: null,
          proposalIds: [] as string[],
          incomplete: false,
        };

    const { risk } = result;
    await store.completeInvestigation(investigationId, {
      score: risk.score,
      level: risk.level,
      novelty: risk.novelty,
      pressure: risk.pressure,
      stakes: risk.stakes,
      summary: result.summary,
      recommendation: result.recommendation,
      counterpartyId: situation.counterparty?.id ?? null,
    });

    if (situation.payment) await store.setPaymentRisk(situation.payment.id, risk.score);

    // Seuil propre à l'entreprise (niveau de vigilance), jamais sous le plancher « faible »
    const threshold = await ai.alertThreshold().catch(() => ALERT_THRESHOLD);
    // Échec = fermé : une analyse incomplète (tâche d'agent en échec) alerte toujours une personne
    const decision = alertDecision({ score: risk.score, level: risk.level, threshold, incomplete: result.incomplete });
    if (decision.create) {
      const level = decision.level;
      const alertId = await store.createAlert({
        investigationId,
        entityType: situation.entityType,
        entityId: situation.entityId,
        level,
        title: result.incomplete ? `Analyse incomplète — ${situation.title}` : `${LEVEL_LABELS[risk.level]} — ${situation.title}`,
        callbackContactId: result.callback.contact?.id ?? null,
        attackTypeId: result.attackTypeId,
        // Montant en jeu : alimente le compteur « argent protégé »
        amountAtStake: situation.amount ?? (situation.payment ? Number(situation.payment.amount) : null),
      });
      // Qui prévenir : catégorie déduite des règles, destinataires de l'équipe, absents remplacés
      // Propositions des agents rattachées à l'alerte (elles attendent la validation d'une personne)
      if (alertId && result.proposalIds.length) {
        await createAdminClient().from("agent_proposals").update({ alert_id: alertId }).in("id", result.proposalIds).eq("organization_id", event.organization_id);
      }
      if (alertId) {
        const concerned = [situation.actorMember?.id, situation.email?.assigned_to].filter((id): id is string => !!id);
        const routed = await routeAlert(createAdminClient(), event.organization_id, alertId, result.findings.filter((f) => f.weight > 0).map((f) => f.code), concerned).catch((e) => {
          console.error("[alertes] routage impossible", e);
          return null;
        });
        // Pièges déclenchés : tracés et comptés (l'attaquant n'en sait rien, aucune réponse ne lui est faite)
        await recordHoneypotHits(event.organization_id, situation, result.findings, alertId).catch((e) => console.error("[pièges] enregistrement impossible", e));
        // Hors messagerie (SMS / WhatsApp) : une boîte mail compromise ne doit pas pouvoir cacher l'alerte
        if (routed?.recipients.length) {
          await notifyAlertOutOfBand(event.organization_id, alertId, level, routed.recipients.map((r) => r.memberId)).catch((e) => console.error("[alertes] envoi hors messagerie impossible", e));
          // Chef d'orchestre (Claude) : faut-il prévenir quelqu'un d'autre (dirigeant imité, valideur) ?
          await leaderEscalation({ organizationId: event.organization_id, alertId, investigationId, level, kind: situation.kind, riskCodes: result.findings.filter((f) => f.outcome === "risk" && f.weight > 0).map((f) => f.code), alreadyNotified: routed.recipients.map((r) => r.memberId), impersonatedMemberId: situation.claimedMember?.id ?? null }).catch((e) => console.error("[agents] escalade impossible", e));
          // Risque critique : appel vocal en plus (sans réponse → le responsable est appelé)
          await callForAlert(event.organization_id, alertId, level, routed.recipients.map((r) => r.memberId)).catch((e) => console.error("[alertes] appel impossible", e));
        }
      }
    }

    await audit({
      organizationId: event.organization_id,
      actorKind: "ai",
      action: "investigation.completed",
      entityType: situation.entityType,
      entityId: situation.entityId,
      metadata: { score: risk.score, level: risk.level, engine: result.engine, findings: result.findings.length, agent_pool: env.AGENT_POOL, incomplete: result.incomplete },
    });
    await store.setEventStatus(event.id, "done");
  } catch (e) {
    console.error("[orchestrator] enquête en échec", e);
    await store.failInvestigation(investigationId, "L'analyse n'a pas pu aboutir. Vérifiez cette situation manuellement.");
    await store.setEventStatus(event.id, "failed");
  }
}

/** Construit la Situation (forme commune à tous les outils) à partir d'un événement. */
async function buildSituation(ai: AiContext, type: string, payload: Record<string, string>): Promise<Situation | null> {
  const empty = { contacts: [], identifiers: { emails: [], domains: [], phones: [], ibans: [] } };

  if (type === "mail.received") {
    const email = await ai.email(payload.emailId);
    if (!email || email.direction !== "inbound") return null;
    return {
      ...empty,
      kind: "email",
      entityType: "email",
      entityId: email.id,
      title: `Mail « ${email.subject.slice(0, 80)} »`,
      occurredAt: new Date(email.received_at),
      email,
      identifiers: { ...empty.identifiers, emails: [email.from_address] },
    };
  }

  if (type === "payment.created") {
    const payment = await ai.payment(payload.paymentId);
    if (!payment) return null;
    const [counterparty, actor] = await Promise.all([
      ai.counterparty(payment.counterparty_id),
      payment.requested_by ? ai.member(payment.requested_by) : null,
    ]);
    return {
      ...empty,
      kind: "payment",
      entityType: "payment",
      entityId: payment.id,
      title: `Virement de ${eur(payment.amount)} à ${counterparty?.name ?? "un tiers"}`,
      occurredAt: new Date(payment.created_at),
      payment,
      counterparty: counterparty ?? undefined,
      actorMember: actor ?? undefined,
      amount: Number(payment.amount),
    };
  }

  if (type === "invoice.received") {
    const invoice = await ai.invoice(payload.invoiceId);
    if (!invoice || invoice.direction !== "purchase") return null;
    const counterparty = await ai.counterparty(invoice.counterparty_id);
    return {
      ...empty,
      kind: "invoice",
      entityType: "invoice",
      entityId: invoice.id,
      title: `Facture électronique ${invoice.external_number ?? ""} de ${counterparty?.name ?? "un fournisseur"} (${eur(invoice.total_ttc)})`,
      occurredAt: new Date(invoice.created_at),
      counterparty: counterparty ?? undefined,
      amount: Number(invoice.total_ttc),
      identifiers: { ...empty.identifiers, ibans: invoice.payment_iban ? [invoice.payment_iban] : [] },
    };
  }

  if (type === "bank_account.added") {
    const bankAccount = await ai.bankAccount(payload.bankAccountId);
    if (!bankAccount) return null;
    const counterparty = await ai.counterparty(bankAccount.counterparty_id);
    return {
      ...empty,
      kind: "bank_account_change",
      entityType: "bank_account",
      entityId: bankAccount.id,
      title: `Nouvel IBAN pour ${counterparty?.name ?? "un tiers"}`,
      occurredAt: new Date(bankAccount.created_at),
      bankAccount,
      counterparty: counterparty ?? undefined,
      identifiers: { ...empty.identifiers, ibans: [bankAccount.iban] },
    };
  }

  return null;
}
