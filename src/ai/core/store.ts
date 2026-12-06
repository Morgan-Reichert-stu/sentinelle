import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/database.types";
import type { Finding, RiskLevel } from "@/ai/types";

/**
 * Écritures de l'IA : uniquement ses propres résultats (enquêtes, étapes,
 * alertes, score de risque). L'IA ne modifie JAMAIS une donnée métier
 * (pas de blocage, pas de paiement, pas d'envoi) : elle recommande.
 */
export function createAiStore(organizationId: string) {
  const db = createAdminClient();

  return {
    async startInvestigation(input: { eventId: string | null; entityType: string; entityId: string; model: string }) {
      const { data, error } = await db
        .from("investigations")
        .insert({
          organization_id: organizationId,
          event_id: input.eventId,
          entity_type: input.entityType,
          entity_id: input.entityId,
          ai_model: input.model,
        })
        .select("id")
        .single();
      if (error || !data) throw new Error(`Création de l'enquête impossible : ${error?.message}`);
      return data.id;
    },

    async addStep(investigationId: string, agent: string, f: Finding, agentRunId?: string | null) {
      await db.from("investigation_steps").insert({
        investigation_id: investigationId,
        organization_id: organizationId,
        agent,
        agent_run_id: agentRunId ?? null,
        tool: f.tool,
        label: f.label,
        outcome: f.outcome === "risk" ? (f.weight >= 30 ? "fail" : "warn") : f.outcome,
        dimension: f.dimension,
        weight: f.weight,
        // Code de la règle : permet de compter ses déclenchements (page Règles)
        detail: { ...(f.detail ?? {}), ...(f.weight > 0 ? { rule: f.code } : {}) } as NonNullable<Json>,
      });
    },

    async completeInvestigation(
      id: string,
      r: { score: number; level: RiskLevel; novelty: number; pressure: number; stakes: number; summary: string; recommendation: string; counterpartyId?: string | null },
    ) {
      await db
        .from("investigations")
        .update({
          status: "completed",
          risk_score: r.score,
          risk_level: r.level,
          novelty: r.novelty,
          pressure: r.pressure,
          stakes: r.stakes,
          summary: r.summary,
          recommendation: r.recommendation,
          counterparty_id: r.counterpartyId ?? null,
          completed_at: new Date().toISOString(),
        })
        .eq("id", id)
        .eq("organization_id", organizationId);
    },

    async failInvestigation(id: string, reason: string) {
      await db
        .from("investigations")
        .update({ status: "failed", summary: reason.slice(0, 500), completed_at: new Date().toISOString() })
        .eq("id", id)
        .eq("organization_id", organizationId);
    },

    async createAlert(input: {
      investigationId: string;
      entityType: string;
      entityId: string;
      level: Exclude<RiskLevel, "none">;
      title: string;
      callbackContactId: string | null;
      amountAtStake?: number | null;
      attackTypeId?: string | null;
    }) {
      const { data } = await db
        .from("alerts")
        .insert({
          organization_id: organizationId,
          investigation_id: input.investigationId,
          entity_type: input.entityType,
          entity_id: input.entityId,
          level: input.level,
          title: input.title,
          callback_contact_id: input.callbackContactId,
          attack_type_id: input.attackTypeId ?? null,
          amount_at_stake: input.amountAtStake != null && input.amountAtStake > 0 ? Math.round(input.amountAtStake * 100) / 100 : null,
        })
        .select("id")
        .single();
      return data?.id ?? null;
    },

    /** Seule écriture sur une table métier : le score affiché sur le paiement. */
    async setPaymentRisk(paymentId: string, score: number) {
      await db.from("payments").update({ risk_score: score }).eq("id", paymentId).eq("organization_id", organizationId);
    },

    async setEventStatus(eventId: string, status: "processing" | "done" | "failed" | "skipped") {
      await db
        .from("events")
        .update({ status, processed_at: status === "processing" ? null : new Date().toISOString() })
        .eq("id", eventId)
        .eq("organization_id", organizationId);
    },
  };
}
