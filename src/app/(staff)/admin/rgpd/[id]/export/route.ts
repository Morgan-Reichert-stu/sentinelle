import { hasFreshStepUp, logStaff, staffOrError } from "@/core/staff/staff";
import { staffDb, isUuid } from "@/core/staff/db";
import { buildAccessExport, sha256Hex, userIdByEmail } from "@/core/staff/compliance";

export const dynamic = "force-dynamic";

/**
 * Copie des données d'une personne (demande d'accès RGPD), en JSON téléchargeable.
 * Exige le droit privacy.requests ET un code TOTP frais (< 5 min). Journalisé (empreinte SHA-256, jamais le contenu).
 */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await staffOrError("privacy.requests");
  if ("error" in g) return new Response("Introuvable", { status: 404 });
  if (!hasFreshStepUp(g.staff)) return new Response("Confirmez d'abord votre identité (code de double authentification) sur la page Demandes RGPD.", { status: 403, headers: { "content-type": "text/plain; charset=utf-8" } });
  const { id } = await params;
  if (!isUuid(id)) return new Response("Introuvable", { status: 404 });
  const db = staffDb();
  const { data: req } = await db.from("privacy_requests").select("id, kind, status, requester_email, user_id").eq("id", id).maybeSingle();
  if (!req || req.kind !== "access") return new Response("Introuvable", { status: 404 });

  const userId: string | null = req.user_id ?? (await userIdByEmail(req.requester_email));
  const body = JSON.stringify(await buildAccessExport({ userId, email: req.requester_email }), null, 2);
  const sha = sha256Hex(body);
  if (req.status === "received") await db.from("privacy_requests").update({ status: "in_progress", handled_by: g.staff.userId }).eq("id", id);
  await logStaff("privacy.access_exported", { type: "privacy_request", id }, { account_found: !!userId, bytes: body.length, sha256: sha }, g.staff.userId);

  return new Response(body, {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="sentinelle-donnees-personnelles-${id.slice(0, 8)}.json"`,
      "cache-control": "no-store",
      "x-content-sha256": sha,
    },
  });
}
