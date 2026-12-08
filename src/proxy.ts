import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { safeNext } from "@/lib/safe-next";
import { blockReason, ipFrom, isSensitivePath, isTrapPath } from "@/core/security/shield";
import { areaOf, hit, isPageView, normalizeRoute } from "@/core/activity/track";

const PUBLIC_PATHS = ["/login", "/signup", "/newsletter", "/guide", "/auth", "/rejoindre", "/confirmer", "/v", "/badge.js", "/api/badge", "/api/lookup", "/site", "/api/try", "/manifest.webmanifest", "/sw.js", "/offline.html", "/icons", "/mentions-legales", "/confidentialite", "/comment-ca-marche", "/connecteurs", "/securite", "/observatoire", "/partenaires-reseau", "/equipe", "/questions", "/nouveautes", "/statut", "/accessibilite", "/conditions", "/compte-suspendu", "/domaine"];

/**
 * Chemins publics qui n'utilisent JAMAIS la session : on ne questionne pas Supabase Auth
 * (un aller-retour réseau de moins par requête). Le badge, collé sur les sites des membres,
 * est appelé à chaque visite de chacun de ces sites : c'est le chemin le plus chaud.
 * Ne pas y mettre /login, /signup, /auth, /rejoindre, /confirmer, /newsletter (session utile).
 */
const SESSIONLESS_PATHS = ["/site", "/guide", "/v", "/badge.js", "/api/badge", "/api/lookup", "/api/try", "/api/v1", "/api/cron", "/manifest.webmanifest", "/sw.js", "/offline.html", "/icons", "/brand", "/introuvable", "/mentions-legales", "/confidentialite", "/comment-ca-marche", "/connecteurs", "/securite", "/observatoire", "/partenaires-reseau", "/equipe", "/questions", "/nouveautes", "/statut", "/accessibilite", "/conditions"];

/** Réécrit vers le labyrinthe en lui transmettant le chemin demandé (en-tête interne, écrasé s'il venait du client). */
function toTrap(request: NextRequest, path: string) {
  const headers = new Headers(request.headers);
  headers.set("x-shield-path", path.slice(0, 300));
  return NextResponse.rewrite(new URL("/api/shield/trap", request.url), { request: { headers } });
}

const matches = (pathname: string, list: string[]) => list.some((p) => pathname === p || pathname.startsWith(`${p}/`));

/**
 * Rafraîchit la session Supabase et redirige les visiteurs non connectés vers /login.
 * (Vérification "optimiste" : l'autorisation réelle est faite côté serveur par getSession() + la RLS.)
 */
export async function proxy(request: NextRequest, event: NextFetchEvent) {
  const response = await handle(request);
  // Mesure d'audience (compteurs agrégés, sans cookie ni IP) : pages réellement affichées et appels d'API, après la réponse
  const { pathname } = request.nextUrl;
  if (response.status < 300 && !pathname.startsWith("/api/shield")) {
    if (pathname.startsWith("/api/v1/")) event.waitUntil(hit("api", normalizeRoute(pathname), "api"));
    else if (isPageView(request.method, request.headers)) {
      event.waitUntil(hit(areaOf(pathname, request.headers.get("user-agent") ?? ""), normalizeRoute(pathname)));
    }
  }
  // Console de l'équipe (/admin) : jamais en cache, jamais indexée, sur TOUTES les réponses (redirection vers /login comprise).
  // Volontairement absente de robots.txt (qui révélerait son adresse).
  if (matches(request.nextUrl.pathname, ["/admin"])) {
    response.headers.set("Cache-Control", "no-store");
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  return response;
}

async function handle(request: NextRequest): Promise<NextResponse> {
  const { pathname } = request.nextUrl;
  // Anciennes adresses de la démo du hackathon (archivée dans la branche archive/demo-hackathon) : introuvables.
  // La réécriture vers une adresse sans page affiche la page « introuvable » (src/app/not-found.tsx).
  if (/^\/(demo|visite|v2)(\/|$)/.test(pathname)) {
    return NextResponse.rewrite(new URL("/introuvable", request.url), { status: 404 });
  }
  // Bouclier : chemins pièges → labyrinthe (enregistré, banni, ralenti)
  if (isTrapPath(pathname)) {
    return toTrap(request, pathname + request.nextUrl.search);
  }
  // Réseau banni : arrêté sur les chemins sensibles (le site vitrine reste lisible).
  // Les API reçoivent de fausses données ; les pages, un refus clair (au cas où ce serait une personne).
  const blocked = isSensitivePath(pathname) ? await blockReason(ipFrom(request.headers)) : null;
  if (blocked) {
    if (blocked === "ban" && pathname.startsWith("/api/")) {
      return toTrap(request, `/api/internal${pathname.slice(4)}${request.nextUrl.search}`);
    }
    return new NextResponse(
      `<!doctype html><html lang="fr"><meta charset="utf-8"><title>Accès bloqué</title><body style="font:16px system-ui;margin:48px;max-width:40rem">${blocked === "network" ? "<h1>Connexion refusée depuis ce réseau</h1><p>Pour protéger les comptes, Sentinelle n’accepte pas les connexions depuis certains VPN, réseaux d’anonymisation ou hébergeurs de serveurs. Désactivez votre VPN, ou connectez-vous depuis le réseau de votre entreprise ou votre connexion mobile.</p>" : "<h1>Accès temporairement bloqué</h1><p>Votre réseau a déclenché nos protections. Si vous pensez qu’il s’agit d’une erreur, réessayez plus tard ou écrivez-nous depuis une autre connexion.</p>"}</body></html>`,
      { status: 403, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } },
    );
  }
  if (matches(pathname, SESSIONLESS_PATHS)) return NextResponse.next();

  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (toSet) => {
          toSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );

  // getClaims() : vérifie le jeton localement (clés de signature asymétriques, sans appel réseau) et
  // rafraîchit la session si besoin ; avec une clé symétrique, il retombe sur getUser(). Le proxy ne fait
  // qu'une vérification optimiste : l'autorisation réelle reste getSession() + la RLS côté serveur.
  const { data: claimsData } = await supabase.auth.getClaims();
  const user = claimsData?.claims?.sub ? { id: claimsData.claims.sub } : null;

  const isPublic = matches(pathname, PUBLIC_PATHS);

  // Visiteur non connecté sur l'adresse principale : le site vitrine
  if (!user && pathname === "/") {
    const url = request.nextUrl.clone();
    url.pathname = "/site";
    return NextResponse.redirect(url);
  }
  if (!user && !isPublic && !pathname.startsWith("/api/v1/")) {
    const url = request.nextUrl.clone();
    // Parcours séparés : la console d'équipe a sa propre porte d'entrée
    url.pathname = matches(pathname, ["/admin", "/admin-activation"]) ? "/login/equipe" : "/login";
    url.searchParams.set("next", safeNext(pathname));
    return NextResponse.redirect(url);
  }
  // Double authentification activée mais pas encore confirmée pour cette session : code TOTP d'abord
  if (user && !isPublic && pathname !== "/login/2fa") {
    const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aal?.nextLevel === "aal2" && aal.currentLevel !== "aal2") {
      if (pathname.startsWith("/api/")) return NextResponse.json({ error: "Double authentification requise." }, { status: 401 });
      const url = request.nextUrl.clone();
      url.pathname = "/login/2fa";
      url.search = "";
      url.searchParams.set("next", safeNext(pathname));
      return NextResponse.redirect(url);
    }
  }
  if (user && ["/login", "/login/partenaire", "/login/equipe", "/signup"].includes(pathname)) {
    // Le jeton peut être encore lisible alors que la session n'existe plus côté Supabase (compte supprimé,
    // session révoquée, déconnexion ailleurs). Les pages, elles, revérifient avec getUser() et renvoient
    // vers /login : sans ce contrôle, /login → / → /login… tourne en boucle. On vérifie donc vraiment,
    // et une session morte est effacée : la page de connexion s'affiche normalement.
    const { data: live } = await supabase.auth.getUser();
    if (!live.user) {
      await supabase.auth.signOut({ scope: "local" });
      return response;
    }
    const url = request.nextUrl.clone();
    // L'accueil « / » aiguille ensuite selon le compte (entreprise, partenaire, équipe : src/core/auth/session.ts)
    url.pathname = pathname === "/login/equipe" ? "/admin" : "/";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  // Fichiers statiques et badge exclus : le proxy ne tourne même pas pour eux
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icons/|brand/|sw.js|offline.html|manifest.webmanifest|badge.js|api/badge/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml|mp4|woff2?)$).*)"],
};
