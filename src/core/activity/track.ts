/**
 * SUIVI D'ACTIVITÉ (mesure d'audience minimale, sans cookie ni IP ni identifiant de personne).
 * Le proxy compte chaque affichage de page (navigation réelle, pas les préchargements) par jour, espace
 * et adresse normalisée (les identifiants et jetons sont remplacés par « : »). Écriture « tire et oublie » :
 * une base lente ne ralentit jamais la page. Lecture : console d'équipe > Activité et audit.
 * Utilisable dans le proxy (pas de "server-only", pas de dépendance Node).
 */
export type ActivityArea = "site" | "acces" | "entreprise" | "partenaire" | "equipe" | "api" | "robots";
export type ActivityKind = "view" | "login" | "api";

export const AREA_LABELS: Record<ActivityArea, string> = {
  site: "Site public",
  acces: "Connexion et inscription",
  entreprise: "Console entreprise",
  partenaire: "Espace partenaire",
  equipe: "Console d'équipe",
  api: "API publique",
  robots: "Robots et moteurs",
};

const ACCESS = ["/login", "/signup", "/rejoindre", "/confirmer", "/onboarding", "/auth", "/appareil", "/valider", "/compte-suspendu", "/lecture-seule", "/domaine"];
const PUBLIC = ["/site", "/v", "/guide", "/securite", "/confidentialite", "/mentions-legales", "/comment-ca-marche", "/connecteurs", "/observatoire", "/partenaires-reseau", "/equipe", "/questions", "/nouveautes", "/statut", "/accessibilite", "/conditions", "/newsletter"];
const under = (p: string, list: string[]) => list.some((x) => p === x || p.startsWith(`${x}/`));

const BOT = /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|headless|lighthouse|curl|wget|python-requests|httpclient|go-http/i;

export function areaOf(pathname: string, userAgent: string): ActivityArea {
  if (pathname.startsWith("/api/v1/")) return "api";
  if (BOT.test(userAgent)) return "robots";
  if (pathname === "/admin" || pathname.startsWith("/admin/") || pathname === "/admin-activation") return "equipe";
  if (pathname === "/portefeuille" || pathname.startsWith("/portefeuille/")) return "partenaire";
  if (under(pathname, ACCESS)) return "acces";
  if (under(pathname, PUBLIC)) return "site";
  return "entreprise";
}

/** Adresse sans identifiant : /v/ma-societe → /v/:, /admin/entreprises/<uuid> → /admin/entreprises/: */
export function normalizeRoute(pathname: string): string {
  const parts = pathname.split("/").map((seg, i, all) => {
    if (!seg) return seg;
    if (/^[0-9a-f-]{16,}$/i.test(seg) || /^\d+$/.test(seg) || /[A-Za-z0-9_-]{24,}/.test(seg)) return ":";
    // Segment variable après ces préfixes (slug d'entreprise, jeton…)
    if (i > 1 && ["v", "rejoindre", "confirmer", "appareil", "client"].includes(all[i - 1])) return ":";
    return seg;
  });
  return (parts.join("/") || "/").slice(0, 120);
}

/** Navigation réelle d'un navigateur (pas un préchargement, pas une ressource). */
export function isPageView(method: string, h: Headers): boolean {
  if (method !== "GET") return false;
  if (h.get("next-router-prefetch") || h.get("purpose") === "prefetch" || h.get("sec-purpose")?.includes("prefetch")) return false;
  if (h.get("rsc")) return false;
  const dest = h.get("sec-fetch-dest");
  if (dest) return dest === "document";
  return (h.get("accept") ?? "").includes("text/html");
}

/** Incrémente le compteur (appel REST direct : marche dans le proxy comme dans le serveur). Ne lève jamais. */
export async function hit(area: ActivityArea, route: string, kind: ActivityKind = "view"): Promise<void> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return;
  try {
    await fetch(`${url}/rest/v1/rpc/activity_hit`, {
      method: "POST",
      headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ p_area: area, p_route: route, p_kind: kind }),
      signal: AbortSignal.timeout(2500),
      cache: "no-store",
    });
  } catch {
    /* mesure d'audience : jamais bloquante */
  }
}
