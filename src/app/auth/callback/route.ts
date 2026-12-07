import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { recordLogin } from "@/core/security/devices";
import { safeNext } from "@/lib/safe-next";
import { homeFor } from "@/core/auth/home";

/**
 * RETOUR DE CONNEXION (Google, Microsoft, et à terme ProConnect).
 * Adresses personnelles acceptées (depuis le 8 décembre 2026). Pas de création de compte par ce chemin :
 * le fournisseur ne fait que prouver l'adresse d'un compte existant (inscription par un partenaire ou l'équipe).
 */
export async function GET(req: NextRequest) {
  const url = req.nextUrl;
  const code = url.searchParams.get("code");
  const next = safeNext(url.searchParams.get("next"));
  const fail = (reason: string) => NextResponse.redirect(new URL(`/login?error=${reason}`, url.origin));

  if (!code) return fail("oauth");
  const supabase = await createClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user?.email) return fail("oauth");

  await recordLogin(data.user, data.session?.access_token);
  // Chaque parcours a son accueil (entreprise, partenaire, équipe) ; double authentification d'abord si elle est activée
  const target = await homeFor(data.user.id, next);
  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal?.nextLevel === "aal2" && aal.currentLevel !== "aal2") return NextResponse.redirect(new URL(`/login/2fa?next=${encodeURIComponent(target)}`, url.origin));
  return NextResponse.redirect(new URL(target, url.origin));
}
