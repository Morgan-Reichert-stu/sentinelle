import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getSession } from "@/core/auth/session";
import { audit } from "@/core/audit/log";
import { alertEvidence, evidenceCsv } from "@/core/evidence/evidence";

/** Téléchargement du dossier de preuves d'une alerte : `?format=csv` (Excel) ou `?format=json`. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ alertId: string }> }) {
  const session = await getSession();
  const id = z.uuid().safeParse((await params).alertId);
  if (!id.success) return NextResponse.json({ error: "Alerte inconnue." }, { status: 400 });
  const ev = await alertEvidence(id.data, session.email);
  if (!ev || ev.meta.organizationId !== session.organization.id) return NextResponse.json({ error: "Alerte introuvable." }, { status: 404 });

  const format = req.nextUrl.searchParams.get("format") === "json" ? "json" : "csv";
  await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: "evidence.exported", entityType: "alert", entityId: id.data, metadata: { format, sha256: ev.sha256 } });

  const name = `sentinelle-preuves-${ev.meta.generatedAt.slice(0, 10)}-${id.data.slice(0, 8)}.${format}`;
  const body = format === "json" ? JSON.stringify(ev, null, 2) : evidenceCsv(ev);
  return new NextResponse(body, {
    headers: {
      "content-type": format === "json" ? "application/json; charset=utf-8" : "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="${name}"`,
      "x-content-sha256": ev.sha256,
      "cache-control": "no-store",
    },
  });
}
