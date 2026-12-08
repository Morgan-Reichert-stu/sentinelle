import { NextResponse } from "next/server";
import { getSession } from "@/core/auth/session";
import { isLimited } from "@/core/security/rate-limit";
import { StaffError } from "@/core/staff/staff";
import { attachmentError, createTicket } from "@/core/support/tickets";
import { CUSTOMER_KINDS, ticketRef } from "@/core/support/ticket-labels";

/**
 * Nouvelle demande d'assistance depuis la console client (formulaire avec pièce jointe facultative ≤ 5 Mo).
 * Route plutôt qu'action serveur : les actions serveur sont limitées à 1 Mo par requête.
 * Contrôles : même origine, session (getSession), limite par personne, champs bornés, fichier vérifié au serveur.
 */
export const dynamic = "force-dynamic";

const json = (body: Record<string, unknown>, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!origin || !host || new URL(origin).host !== host) return json({ error: "Requête refusée." }, 403);
  if (Number(req.headers.get("content-length") ?? 0) > 6 * 1024 * 1024) return json({ error: "Envoi trop volumineux (5 Mo au plus pour la pièce jointe)." }, 413);

  const session = await getSession();
  if (await isLimited("supportTicketUser", session.userId)) return json({ error: "Vous avez ouvert beaucoup de demandes en peu de temps. Réessayez dans une heure, ou complétez une demande existante." }, 429);

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return json({ error: "Formulaire illisible." }, 400);
  }
  const kind = String(form.get("kind") ?? "");
  const subject = String(form.get("subject") ?? "").trim();
  const body = String(form.get("body") ?? "").trim();
  const f = form.get("file");
  const file = f instanceof File && f.size > 0 ? f : null;
  if (!CUSTOMER_KINDS.some((k) => k.value === kind)) return json({ error: "Choisissez le type de demande." }, 400);
  if (subject.length < 3 || subject.length > 200) return json({ error: "Le sujet compte entre 3 et 200 caractères." }, 400);
  if (body.length < 10 || body.length > 10_000) return json({ error: "Décrivez votre demande en 10 caractères au moins (10 000 au plus)." }, 400);
  const fileErr = attachmentError(file);
  if (fileErr) return json({ error: fileErr }, 400);

  try {
    const t = await createTicket({
      kind: kind as (typeof CUSTOMER_KINDS)[number]["value"],
      subject,
      body,
      priority: kind === "signalement" ? "high" : "normal",
      organizationId: session.organization.id,
      requesterUserId: session.userId,
      file,
    });
    return json({ ok: `Demande ${ticketRef(t.number)} envoyée. Vous recevrez un mail à chaque réponse de l'équipe.`, id: t.id });
  } catch (e) {
    const message = e instanceof StaffError ? e.message : "La demande n'a pas pu être envoyée. Réessayez dans un instant.";
    return json({ error: message }, 500);
  }
}
