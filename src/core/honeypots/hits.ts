import "server-only";
import { createHash } from "node:crypto";
import { routeAlert } from "@/core/team/alert-routing";
import { notifyAlertOutOfBand } from "@/core/notify/out-of-band";
import type { Finding, Situation } from "@/ai/types";
import { env } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * PIÈGES — enregistrement des déclenchements. Rien n'est jamais renvoyé à l'attaquant.
 * Données minimales : ni adresse IP en clair, ni contenu du mail (déjà dans l'analyse).
 */
const SOURCE: Record<Situation["kind"], "email" | "invoice" | "payment" | "bank_account"> = {
  email: "email", invoice: "invoice", payment: "payment", bank_account_change: "bank_account", counterparty: "email",
};

async function bump(honeypotId: string, at: string) {
  const db = createAdminClient();
  const { data } = await db.from("honeypots").select("hits").eq("id", honeypotId).single();
  await db.from("honeypots").update({ hits: (data?.hits ?? 0) + 1, last_hit_at: at }).eq("id", honeypotId);
}

/** Après une analyse : les signaux « honeypot.* » deviennent des déclenchements tracés. */
export async function recordHoneypotHits(organizationId: string, situation: Situation, findings: Finding[], alertId: string | null) {
  const hits = findings.filter((f) => f.code.startsWith("honeypot.") && typeof f.detail?.honeypotId === "string");
  if (!hits.length) return 0;
  const db = createAdminClient();
  const at = new Date().toISOString();
  for (const f of hits) {
    const honeypotId = f.detail!.honeypotId as string;
    const { error } = await db.from("honeypot_hits").insert({
      organization_id: organizationId, honeypot_id: honeypotId, occurred_at: at, source: SOURCE[situation.kind], entity_id: situation.entityId, alert_id: alertId,
      details: { signal: f.code, sender_domain: situation.email?.from_address.split("@")[1] ?? null },
    });
    if (!error) await bump(honeypotId, at);
  }
  return hits.length;
}

/** Empreinte non réversible de l'adresse IP : permet de compter les visiteurs distincts, sans la garder. */
export const ipFingerprint = (ip: string) => createHash("sha256").update(`stl-honeypot:${env.SUPABASE_SERVICE_ROLE_KEY}:${ip}`).digest("hex").slice(0, 16);

const ALERT_EVERY_MS = 3600_000;

/**
 * Lien piège ouvert. Retourne false si le jeton n'est pas un piège actif.
 * Une alerte au plus par heure et par piège (les ouvertures suivantes sont seulement comptées).
 */
export async function recordLinkHit(token: string, visitor: { ip: string; userAgent: string | null; referer: string | null }) {
  const db = createAdminClient();
  const { data: trap } = await db.from("honeypots").select("id, organization_id, label, last_hit_at").eq("kind", "link").eq("value", token).eq("is_active", true).maybeSingle();
  if (!trap) return false;
  const at = new Date();
  let alertId: string | null = null;
  const recent = trap.last_hit_at && at.getTime() - new Date(trap.last_hit_at).getTime() < ALERT_EVERY_MS;
  if (!recent) {
    const summary = `Le lien piège « ${trap.label} » vient d'être ouvert. Ce lien n'existe que dans un document leurre : quelqu'un lit des documents qu'il ne devrait pas avoir.`;
    const recommendation = "Cherchez où le document leurre était rangé (dossier partagé, messagerie, poste de travail) et qui y a accès. Changez les mots de passe des comptes concernés et prévenez votre prestataire informatique.";
    const { data: inv } = await db
      .from("investigations")
      .insert({ organization_id: trap.organization_id, entity_type: "honeypot", entity_id: trap.id, status: "completed", risk_score: 70, risk_level: "high", summary, recommendation, ai_model: "règles", completed_at: at.toISOString(), pressure: 0, novelty: 70, stakes: 40 })
      .select("id")
      .single();
    if (inv) {
      await db.from("investigation_steps").insert({ investigation_id: inv.id, organization_id: trap.organization_id, agent: "investigator", tool: "honeypot_link", label: `Lien piège ouvert (${trap.label})`, outcome: "fail", dimension: "novelty", weight: 70, detail: { browser: (visitor.userAgent ?? "").slice(0, 120) } });
      const { data: alert } = await db.from("alerts").insert({ organization_id: trap.organization_id, investigation_id: inv.id, entity_type: "honeypot", entity_id: trap.id, level: "high", title: `Piège déclenché — lien « ${trap.label} » ouvert`, status: "open" }).select("id").single();
      alertId = alert?.id ?? null;
      if (alertId) {
        const routed = await routeAlert(db, trap.organization_id, alertId, ["honeypot.link_opened"], []).catch(() => null);
        if (routed?.recipients.length) await notifyAlertOutOfBand(trap.organization_id, alertId, "high", routed.recipients.map((r) => r.memberId)).catch(() => null);
      }
    }
  }
  await db.from("honeypot_hits").insert({
    organization_id: trap.organization_id, honeypot_id: trap.id, occurred_at: at.toISOString(), source: "link", alert_id: alertId,
    details: { visitor: ipFingerprint(visitor.ip), browser: (visitor.userAgent ?? "").slice(0, 160), from: visitor.referer ? safeHost(visitor.referer) : null },
  });
  await bump(trap.id, at.toISOString());
  return true;
}

const safeHost = (url: string) => {
  try {
    return new URL(url).host;
  } catch {
    return null;
  }
};
