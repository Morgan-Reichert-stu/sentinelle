import { NextResponse, type NextRequest } from "next/server";
import { getSession } from "@/core/auth/session";
import { audit } from "@/core/audit/log";
import { CATEGORY, toCsv } from "@/core/evidence/evidence";
import { createClient } from "@/lib/supabase/server";

/**
 * JOURNAL DES ALERTES (CSV) : tout ce que Sentinelle a relevé sur une période, une ligne par alerte,
 * avec l'identifiant suspect (expéditeur ou IBAN). Pour l'expert-comptable, l'assureur ou un dépôt de plainte.
 * `?days=90` (7 à 730).
 */
const STATUS: Record<string, string> = { open: "À traiter", fraud: "Fraude confirmée", legit: "Légitime", dismissed: "Écartée" };
const LEVEL: Record<string, string> = { low: "Faible", medium: "Moyen", high: "Élevé", critical: "Critique" };

export async function GET(req: NextRequest) {
  const session = await getSession();
  const days = Math.min(730, Math.max(7, Number(req.nextUrl.searchParams.get("days")) || 90));
  const since = new Date(Date.now() - days * 86_400_000).toISOString();
  const db = await createClient();
  const { data: alerts } = await db
    .from("alerts")
    .select("id, created_at, title, level, status, category, amount_at_stake, entity_type, entity_id, resolved_at, investigations(risk_score)")
    .eq("organization_id", session.organization.id)
    .gte("created_at", since)
    .order("created_at", { ascending: false });
  const list = alerts ?? [];
  const ids = (t: string) => list.filter((a) => a.entity_type === t && a.entity_id).map((a) => a.entity_id!);
  const [{ data: emails }, { data: payments }] = await Promise.all([
    ids("email").length ? db.from("emails").select("id, from_address, subject").in("id", ids("email")) : Promise.resolve({ data: [] as { id: string; from_address: string; subject: string }[] }),
    ids("payment").length ? db.from("payments").select("id, iban").in("id", ids("payment")) : Promise.resolve({ data: [] as { id: string; iban: string }[] }),
  ]);
  const ident = (a: (typeof list)[number]) =>
    a.entity_type === "email" ? emails?.find((e) => e.id === a.entity_id)?.from_address ?? "" : a.entity_type === "payment" ? payments?.find((p) => p.id === a.entity_id)?.iban ?? "" : "";

  const csv = toCsv(
    ["Date", "Alerte", "Gravité", "Score", "Catégorie", "Élément suspect", "Montant en jeu (€)", "Statut", "Résolue le", "Référence"],
    list.map((a) => [
      a.created_at,
      a.title,
      LEVEL[a.level] ?? a.level,
      (a.investigations as unknown as { risk_score: number | null } | null)?.risk_score ?? "",
      a.category ? CATEGORY[a.category] ?? a.category : "",
      ident(a),
      a.amount_at_stake ?? "",
      STATUS[a.status] ?? a.status,
      a.resolved_at ?? "",
      a.id,
    ]),
  );
  await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: "evidence.journal_exported", metadata: { days, count: list.length } });
  return new NextResponse(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="sentinelle-journal-${days}j-${new Date().toISOString().slice(0, 10)}.csv"`,
      "cache-control": "no-store",
    },
  });
}
