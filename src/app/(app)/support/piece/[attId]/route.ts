import { NextResponse } from "next/server";
import { getSession } from "@/core/auth/session";
import { isUuid } from "@/core/staff/db";
import { attachmentUrl, customerAttachment } from "@/core/support/tickets";

/** Pièce jointe d'une demande, pour un membre de l'entreprise concernée (jamais celle d'une note interne). Lien signé de 60 s. */
export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ attId: string }> }) {
  const { attId } = await params;
  const session = await getSession();
  if (!isUuid(attId)) return new NextResponse("Introuvable", { status: 404 });
  const att = await customerAttachment(session.organization.id, attId);
  if (!att) return new NextResponse("Introuvable", { status: 404 });
  const url = await attachmentUrl(att);
  if (!url) return new NextResponse("Pièce jointe indisponible (supprimée 90 jours après la clôture de la demande).", { status: 410 });
  return NextResponse.redirect(url, { status: 303, headers: { "Cache-Control": "no-store" } });
}
