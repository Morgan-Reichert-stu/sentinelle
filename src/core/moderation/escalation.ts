import "server-only";
import { z } from "zod";
import { staffDb } from "@/core/staff/db";
import { sendMail } from "@/core/security/mailer";
import { env } from "@/lib/env";

/**
 * ESCALADE AUTOMATIQUE DE LA MODÉRATION.
 * Une règle active (escalation_rules) dit : « au moins N signalements de la communauté de gravité ≥ G en H heures
 * pour une même entreprise → action ». Actions :
 *  - notify_admins  : mail à chaque administrateur et super-administrateur de l'équipe ;
 *  - raise_priority : les signalements de modération ouverts de la communauté pour cette entreprise passent en gravité élevée.
 * Idempotent : un déclenchement par règle, entreprise et fenêtre (table escalation_firings, contrainte unique,
 * et aucun nouveau déclenchement tant qu'un autre a eu lieu dans la fenêtre). Appelée par /api/cron/moderation
 * et après chaque signalement de la communauté (pour l'entreprise signalée seulement).
 */
export const ESCALATION_ACTIONS = ["notify_admins", "raise_priority"] as const;
export type EscalationAction = (typeof ESCALATION_ACTIONS)[number];
export const ACTION_LABELS: Record<EscalationAction, string> = {
  notify_admins: "Prévenir les administrateurs par mail",
  raise_priority: "Relever la gravité à « élevée »",
};

export const Condition = z.object({
  severity: z.enum(["low", "medium", "high"]),
  count: z.coerce.number().int().min(1).max(1000),
  window_hours: z.coerce.number().int().min(1).max(720),
});
export type EscalationCondition = z.infer<typeof Condition>;

export type EscalationRule = { id: string; name: string; condition: EscalationCondition; action: EscalationAction; enabled: boolean; updated_at: string };

const SEVERITY_WORD: Record<EscalationCondition["severity"], string> = { high: "graves", medium: "de gravité moyenne ou plus", low: "de toute gravité" };

/** Phrase lisible d'une condition : « 3 signalements graves en 24 h ». */
export function describeCondition(c: EscalationCondition): string {
  return `${c.count} signalement${c.count > 1 ? "s" : ""} ${SEVERITY_WORD[c.severity]} en ${c.window_hours} h pour une même entreprise`;
}

export async function listEscalationRules(): Promise<EscalationRule[]> {
  const { data } = await staffDb().from("escalation_rules").select("id, name, condition, action, enabled, updated_at").order("created_at");
  return ((data ?? []) as { id: string; name: string; condition: unknown; action: EscalationAction; enabled: boolean; updated_at: string }[]).flatMap((r) => {
    const c = Condition.safeParse(r.condition);
    return c.success ? [{ ...r, condition: c.data }] : [];
  });
}

async function adminEmails(): Promise<string[]> {
  const db = staffDb();
  const { data } = await db.from("staff_members").select("user_id, role").in("role", ["admin", "superadmin"]).limit(50);
  const emails = await Promise.all(
    ((data ?? []) as { user_id: string }[]).map(async (m) => {
      const { data: u } = await db.auth.admin.getUserById(m.user_id);
      return u?.user?.email ?? null;
    }),
  );
  return [...new Set(emails.filter((e): e is string => !!e))];
}

/** Applique les règles actives. `onlyOrg` : limite à une entreprise (appel après un signalement). */
export async function runEscalation(onlyOrg?: string): Promise<{ fired: number; failed: number }> {
  const db = staffDb();
  const rules = (await listEscalationRules()).filter((r) => r.enabled);
  let fired = 0;
  let failed = 0;
  let admins: string[] | null = null;
  const app = env.APP_URL.replace(/\/$/, "");

  for (const rule of rules) {
    const { severity, count, window_hours } = rule.condition;
    const { data, error } = await db.rpc("moderation_escalation_candidates", { p_severity: severity, p_count: count, p_window_hours: window_hours });
    if (error) {
      console.error("[escalation] règle en échec", rule.name, error.message);
      failed++;
      continue;
    }
    const candidates = ((data ?? []) as { organization_id: string; report_count: number }[]).filter((c) => !onlyOrg || c.organization_id === onlyOrg);
    const windowMs = window_hours * 3600_000;
    for (const c of candidates) {
      const since = new Date(Date.now() - windowMs).toISOString();
      const { data: recent } = await db
        .from("escalation_firings")
        .select("id")
        .eq("rule_id", rule.id)
        .eq("organization_id", c.organization_id)
        .gt("fired_at", since)
        .limit(1);
      if (recent?.length) continue;
      // Fenêtre fixe : la contrainte unique empêche deux déclenchements simultanés (tâche planifiée + signalement)
      const windowStart = new Date(Math.floor(Date.now() / windowMs) * windowMs).toISOString();
      const { error: insErr } = await db
        .from("escalation_firings")
        .insert({ rule_id: rule.id, organization_id: c.organization_id, window_start: windowStart, report_count: c.report_count });
      if (insErr) {
        if (insErr.code !== "23505") console.error("[escalation] déclenchement non enregistré", insErr.message);
        continue;
      }
      fired++;

      const { data: org } = await db.from("organizations").select("name").eq("id", c.organization_id).maybeSingle();
      const name = (org?.name as string | undefined) ?? "Entreprise";
      if (rule.action === "notify_admins") {
        admins ??= await adminEmails();
        const text = [
          `Règle d'escalade : ${rule.name}`,
          `${name} a reçu ${c.report_count} signalement(s) de la communauté ${SEVERITY_WORD[severity]} en ${window_hours} h.`,
          "",
          `Dossier : ${app}/admin/entreprises/${c.organization_id}`,
          `File de modération : ${app}/admin/moderation`,
          "",
          "Message automatique de la console d'équipe Sentinelle. Ne contient aucune donnée de la personne qui a signalé.",
        ].join("\n");
        await Promise.all(admins.map((to) => sendMail({ to, subject: `[Sentinelle] Escalade : ${name}`, text })));
      } else {
        await db
          .from("moderation_flags")
          .update({ severity: "high" })
          .eq("organization_id", c.organization_id)
          .eq("status", "open")
          .like("rule", "user.community.%")
          .neq("severity", "high");
      }
      // Journal de l'équipe (ajout seul), auteur « système »
      const { error: logErr } = await db.from("staff_audit").insert({
        staff_user_id: null,
        action: "escalation.fired",
        target_type: "organization",
        target_id: c.organization_id,
        detail: { rule_id: rule.id, rule: rule.name, action: rule.action, reports: c.report_count, window_start: windowStart, recipients: rule.action === "notify_admins" ? admins?.length ?? 0 : undefined },
      });
      if (logErr) console.error("[escalation] journal", logErr.message);
    }
  }
  return { fired, failed };
}
