import { NextResponse } from "next/server";
import { staffOrError, logStaff } from "@/core/staff/staff";
import { isUuid } from "@/core/staff/db";
import { attachmentUrl, staffAttachment } from "@/core/support/tickets";

/** Pièce jointe d'un ticket (console d'équipe) : droit vérifié, consultation journalisée, lien signé de 60 s. */
export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ attId: string }> }) {
  const { attId } = await params;
  const g = await staffOrError("tickets.read");
  if ("error" in g || !isUuid(attId)) return new NextResponse("Introuvable", { status: 404 });
  const att = await staffAttachment(attId);
  if (!att) return new NextResponse("Introuvable", { status: 404 });
  const url = await attachmentUrl(att);
  if (!url) return new NextResponse("Pièce jointe indisponible", { status: 410 });
  await logStaff("ticket.attachment_opened", { type: "support_attachment", id: att.id }, { ticket_id: att.ticket_id }, g.staff.userId);
  return NextResponse.redirect(url, { status: 303, headers: { "Cache-Control": "no-store" } });
}
