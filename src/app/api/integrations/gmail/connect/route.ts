import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { requirePermission } from "@/core/auth/session";
import { gmailAuthUrl, gmailConfigured } from "@/core/integrations/gmail-sync";

/** GET /api/integrations/gmail/connect — envoie l'administrateur chez Google pour autoriser la lecture seule. */
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  await requirePermission("settings.manage");
  const back = new URL("/connectors", req.nextUrl.origin);
  if (!gmailConfigured()) {
    back.searchParams.set("gmail", "indisponible");
    return NextResponse.redirect(back);
  }
  // Jeton anti-détournement : renvoyé par Google, comparé au cookie au retour
  const state = randomBytes(24).toString("base64url");
  const res = NextResponse.redirect(gmailAuthUrl(`${req.nextUrl.origin}/api/integrations/gmail/callback`, state));
  res.cookies.set("stl_gmail_state", state, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/api/integrations/gmail", maxAge: 600 });
  return res;
}
