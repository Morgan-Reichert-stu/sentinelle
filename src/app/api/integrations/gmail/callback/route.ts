import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { requirePermission } from "@/core/auth/session";
import { connectGmail, syncGmail } from "@/core/integrations/gmail-sync";

/** GET /api/integrations/gmail/callback — retour de Google après l'autorisation. */
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const session = await requirePermission("settings.manage");
  const back = new URL("/connectors", req.nextUrl.origin);
  const done = (result: string) => {
    back.searchParams.set("gmail", result);
    const res = NextResponse.redirect(back);
    res.cookies.delete({ name: "stl_gmail_state", path: "/api/integrations/gmail" });
    return res;
  };
  const state = Buffer.from(req.nextUrl.searchParams.get("state") ?? "");
  const expected = Buffer.from(req.cookies.get("stl_gmail_state")?.value ?? "");
  if (!expected.length || state.length !== expected.length || !timingSafeEqual(state, expected)) return done("refuse");
  const code = req.nextUrl.searchParams.get("code");
  if (!code) return done("annule");
  try {
    await connectGmail({ organizationId: session.organization.id, memberId: session.member.id, userId: session.userId, code, redirectUri: `${req.nextUrl.origin}/api/integrations/gmail/callback` });
    await syncGmail(session.organization.id);
    return done("connecte");
  } catch (e) {
    console.error("[gmail] connexion impossible :", (e as Error).message);
    return done("erreur");
  }
}
