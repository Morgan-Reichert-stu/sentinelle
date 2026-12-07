import { NextResponse, type NextRequest } from "next/server";
import { FREE_EMAIL_PROVIDERS } from "@/ai/tools/lib/strings";
import { createClient } from "@/lib/supabase/server";
import { recordLogin } from "@/core/security/devices";

/**
 * RETOUR DE CONNEXION (Google, Microsoft, et à terme ProConnect).
 * Même règle que pour le code par mail : **adresse professionnelle uniquement**.
 * Un compte Gmail ou Outlook.com personnel est refusé ; un compte Google Workspace ou
 * Microsoft 365 au domaine de l'entreprise est accepté.
 */
export async function GET(req: NextRequest) {
  const url = req.nextUrl;
  const code = url.searchParams.get("code");
  const nextParam = url.searchParams.get("next") ?? "/";
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/";
  const fail = (reason: string) => NextResponse.redirect(new URL(`/login?error=${reason}`, url.origin));

  if (!code) return fail("oauth");
  const supabase = await createClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user?.email) return fail("oauth");

  const domain = data.user.email.split("@")[1]?.toLowerCase() ?? "";
  if (FREE_EMAIL_PROVIDERS.has(domain)) {
    await supabase.auth.signOut();
    return fail("personal");
  }
  await recordLogin(data.user, data.session?.access_token);
  return NextResponse.redirect(new URL(next, url.origin));
}
