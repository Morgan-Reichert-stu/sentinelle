import { headers } from "next/headers";
import { hasFreshStepUp, logStaff, staffLimited, staffOrError } from "@/core/staff/staff";
import { staffDb, isUuid } from "@/core/staff/db";
import { buildLegalCsv, LEGAL_REASON_LABELS, LEGAL_REASONS, LEGAL_TABLES, type LegalTable } from "@/core/staff/compliance";

export const dynamic = "force-dynamic";

const back = (req: Request, code: string) => Response.redirect(new URL(`/admin/logs/export?erreur=${code}`, req.url), 303);

/** Même origine seulement (formulaire de la console) : un site tiers ne peut pas déclencher un export. */
async function sameOrigin(req: Request): Promise<boolean> {
  const h = await headers();
  const origin = h.get("origin");
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host && new URL(req.url).pathname.startsWith("/admin/");
  } catch {
    return false;
  }
}

/**
 * Export légal des journaux en CSV. Droit logs.export + code TOTP frais (< 5 min). L'export est inscrit dans
 * legal_exports (motif, périmètre, nombre de lignes, empreinte SHA-256) et dans le journal de l'équipe.
 */
export async function POST(req: Request) {
  const g = await staffOrError("logs.export");
  if ("error" in g) return new Response("Introuvable", { status: 404 });
  if (!(await sameOrigin(req))) return back(req, "origine");
  if (!hasFreshStepUp(g.staff)) return back(req, "identite");
  if (await staffLimited(`legal-export:${g.staff.userId}`, 10, 3600)) return new Response("Trop d'exports en une heure.", { status: 429 });

  const form = await req.formData();
  const reasonKind = String(form.get("reason_kind") ?? "") as (typeof LEGAL_REASONS)[number];
  const detail = String(form.get("reason") ?? "").trim().slice(0, 900);
  if (!LEGAL_REASONS.includes(reasonKind) || detail.length < 10) return back(req, "motif");
  const tables = [...new Set(form.getAll("tables").map(String))].filter((t): t is LegalTable => (LEGAL_TABLES as readonly string[]).includes(t));
  if (!tables.length) return back(req, "tables");
  const fromDay = String(form.get("from") ?? "");
  const toDay = String(form.get("to") ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fromDay) || !/^\d{4}-\d{2}-\d{2}$/.test(toDay)) return back(req, "periode");
  const from = new Date(`${fromDay}T00:00:00Z`);
  const to = new Date(new Date(`${toDay}T00:00:00Z`).getTime() + 86_400_000); // fin incluse
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || to <= from || to.getTime() - from.getTime() > 366 * 86_400_000) return back(req, "periode");
  const orgRaw = String(form.get("organization_id") ?? "").trim();
  if (orgRaw && !isUuid(orgRaw)) return back(req, "entreprise");

  const scope = { tables, from: from.toISOString(), to: to.toISOString(), organizationId: orgRaw || null };
  let out: Awaited<ReturnType<typeof buildLegalCsv>>;
  try {
    out = await buildLegalCsv(scope);
  } catch (e) {
    console.error("[legal-export]", e instanceof Error ? e.message : e);
    return back(req, "lecture");
  }

  const reason = `${LEGAL_REASON_LABELS[reasonKind]} : ${detail}`;
  const { data: row, error } = await staffDb()
    .from("legal_exports")
    .insert({
      requested_by: g.staff.userId,
      reason,
      scope: { tables, from: scope.from, to: scope.to, organization_id: scope.organizationId, truncated: out.truncated },
      row_count: out.rows,
      file_sha256: out.sha256,
    })
    .select("id")
    .single();
  // Pas de registre = pas d'export (traçabilité obligatoire)
  if (error || !row) return back(req, "lecture");
  await logStaff("logs.legal_export", { type: "legal_export", id: row.id }, { reason, tables, from: scope.from, to: scope.to, organization_id: scope.organizationId, rows: out.rows, sha256: out.sha256 }, g.staff.userId);

  return new Response(out.csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="sentinelle-export-legal-${new Date().toISOString().slice(0, 10)}-${String(row.id).slice(0, 8)}.csv"`,
      "cache-control": "no-store",
      "x-content-sha256": out.sha256,
    },
  });
}
