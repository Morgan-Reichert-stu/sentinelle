import "server-only";
import { staffDb } from "@/core/staff/db";
import { REASON_LABELS, REASON_SEVERITY, maxSeverity, type ReportReason, type Severity } from "./labels";
export { REPORT_REASONS, REASON_LABELS, REASON_HINTS, REASON_SEVERITY, type ReportReason, type Severity } from "./labels";

/**
 * SIGNALEMENTS PAR LA COMMUNAUTÉ (fiche publique /v/<slug>, fiche partenaire de la console).
 * Chaque signalement est gardé (community_reports) et alimente UN signalement de modération ouvert par
 * entreprise et par motif (moderation_flags, source 'user', règle « user.community.<motif> ») : le détail
 * compte les signalements reçus, la gravité suit le motif le plus grave.
 * L'auteur n'est jamais montré à l'entreprise signalée ; aucune IP n'est stockée (HMAC seulement).
 */
export const TARGET_LABELS: Record<string, string> = { organization: "Fiche partenaire (console)", public_page: "Fiche publique" };

export type ReportInput = {
  targetType: "organization" | "public_page";
  targetId: string;
  reason: ReportReason;
  details: string | null;
  reporterOrgId: string | null;
  reporterUserId: string | null;
  reporterHash: string | null;
};

/** Même auteur (IP ou compte), même fiche, dans les 24 h : on ne compte pas deux fois. */
export async function isDuplicateReport(input: Pick<ReportInput, "targetId" | "reporterHash" | "reporterUserId">): Promise<boolean> {
  const since = new Date(Date.now() - 24 * 3600_000).toISOString();
  let q = staffDb().from("community_reports").select("id").eq("target_id", input.targetId).gt("created_at", since).limit(1);
  if (input.reporterUserId) q = q.eq("reporter_user_id", input.reporterUserId);
  else if (input.reporterHash) q = q.eq("reporter_hash", input.reporterHash);
  else return false;
  const { data } = await q;
  return !!data?.length;
}

/** Enregistre le signalement et met à jour (ou crée) le signalement de modération correspondant. */
export async function recordCommunityReport(input: ReportInput): Promise<{ id: string; flagId: string | null }> {
  const db = staffDb();
  const severity = REASON_SEVERITY[input.reason];
  const { data: report, error } = await db
    .from("community_reports")
    .insert({
      target_type: input.targetType,
      target_id: input.targetId,
      reason: input.reason,
      severity,
      details: input.details,
      reporter_org_id: input.reporterOrgId,
      reporter_user_id: input.reporterUserId,
      reporter_hash: input.reporterHash,
    })
    .select("id")
    .single();
  if (error || !report) throw new Error(`community_report: ${error?.message ?? "insert"}`);

  const flagId = await upsertFlag(input.targetId, input.reason, input.targetType);
  if (flagId) await db.from("community_reports").update({ flag_id: flagId }).eq("id", report.id);
  return { id: report.id as string, flagId };
}

async function upsertFlag(orgId: string, reason: ReportReason, origin: ReportInput["targetType"]): Promise<string | null> {
  const db = staffDb();
  const rule = `user.community.${reason}`;
  const now = new Date().toISOString();
  const severity = REASON_SEVERITY[reason];
  for (let attempt = 0; attempt < 2; attempt++) {
    const { data: open } = await db
      .from("moderation_flags")
      .select("id, severity, detail")
      .eq("rule", rule)
      .eq("organization_id", orgId)
      .eq("status", "open")
      .maybeSingle();
    if (open) {
      const detail = (open.detail ?? {}) as Record<string, unknown>;
      const n = Number(detail["signalements"] ?? 1) + 1;
      await db
        .from("moderation_flags")
        .update({ severity: maxSeverity(open.severity as Severity, severity), detail: { ...detail, signalements: n, dernier: now, origine: TARGET_LABELS[origin] } })
        .eq("id", open.id);
      return open.id as string;
    }
    const { data: created, error } = await db
      .from("moderation_flags")
      .insert({
        organization_id: orgId,
        source: "user",
        rule,
        severity,
        title: `Signalé par la communauté : ${REASON_LABELS[reason].toLowerCase()}`,
        detail: { signalements: 1, dernier: now, origine: TARGET_LABELS[origin] },
      })
      .select("id")
      .single();
    if (created) return created.id as string;
    // 23505 : un autre signalement vient de créer le même signalement ouvert → on le relit et on le met à jour
    if (error?.code !== "23505") {
      console.error("[community] signalement de modération impossible", error?.message);
      return null;
    }
  }
  return null;
}

export type CommunityReportRow = {
  id: string;
  target_type: string;
  target_id: string;
  reason: ReportReason;
  severity: Severity;
  details: string | null;
  reporter_org_id: string | null;
  reporter_user_id: string | null;
  status: string;
  flag_id: string | null;
  created_at: string;
};

const COLUMNS = "id, target_type, target_id, reason, severity, details, reporter_org_id, reporter_user_id, status, flag_id, created_at";

/** Signalements liés à des signalements de modération (file de modération). Lecture serveur, après requireStaff. */
export async function reportsForFlags(flagIds: string[]): Promise<Map<string, CommunityReportRow[]>> {
  const out = new Map<string, CommunityReportRow[]>();
  if (!flagIds.length) return out;
  const { data } = await staffDb().from("community_reports").select(COLUMNS).in("flag_id", flagIds).order("created_at", { ascending: false }).limit(500);
  for (const r of (data ?? []) as CommunityReportRow[]) {
    const list = out.get(r.flag_id!) ?? [];
    if (list.length < 10) list.push(r);
    out.set(r.flag_id!, list);
  }
  return out;
}

/** Derniers signalements reçus par une entreprise (fiche entreprise de la console). */
export async function reportsForOrg(orgId: string, limit = 20): Promise<CommunityReportRow[]> {
  const { data } = await staffDb().from("community_reports").select(COLUMNS).eq("target_id", orgId).order("created_at", { ascending: false }).limit(limit);
  return (data ?? []) as CommunityReportRow[];
}

/** Noms des entreprises qui ont signalé (visibles de l'équipe seulement, jamais de l'entreprise signalée). */
export async function orgNames(ids: (string | null)[]): Promise<Map<string, string>> {
  const unique = [...new Set(ids.filter((x): x is string => !!x))];
  if (!unique.length) return new Map();
  const { data } = await staffDb().from("organizations").select("id, name").in("id", unique);
  return new Map(((data ?? []) as { id: string; name: string }[]).map((o) => [o.id, o.name]));
}
