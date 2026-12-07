import { badgeStatus, callerHost } from "@/core/badge/badge";
import { cached } from "@/core/lookups/cache";
import { clientIp } from "@/core/security/client-ip";
import { featureGuard } from "@/core/staff/features";

/**
 * GET /api/badge/{slug} — statut du badge pour la page qui l'affiche.
 * Public, sans cookie ; la réponse dépend de l'origine fournie par le navigateur (Origin / Referer).
 *
 * Route la plus sollicitée à terme (un appel par visite de chaque site membre) :
 *  - JAMAIS de cache partagé (CDN) : la réponse dépend du site appelant, et un CDN qui ignorerait `Vary`
 *    pourrait servir au faux site la réponse verte du vrai. Seulement le cache du navigateur (`private`, 60 s)
 *    et un cache mémoire serveur (clé slug + hôte) ; un retrait de certification se propage en 2 minutes au plus ;
 *  - limite d'usage par IP en mémoire (sans requête en base, pour ne pas déplacer la charge).
 */
const TTL_MS = 60_000;
const CACHE = "private, max-age=60";

const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 120;
const hits = new Map<string, { start: number; count: number }>();

function limited(ip: string): boolean {
  const now = Date.now();
  const h = hits.get(ip);
  if (!h || now - h.start > WINDOW_MS) {
    hits.set(ip, { start: now, count: 1 });
    if (hits.size > 5000) hits.delete(hits.keys().next().value!);
    return false;
  }
  h.count += 1;
  return h.count > MAX_PER_WINDOW;
}

const CORS = { "Access-Control-Allow-Origin": "*", Vary: "Origin, Referer" };

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  if (limited(await clientIp())) {
    return Response.json({ status: "rate_limited" }, { status: 429, headers: { ...CORS, "Cache-Control": "no-store", "Retry-After": "60" } });
  }
  // Badge coupé par l'équipe : statut neutre (le script affiche « Vérification impossible », jamais vert)
  if (await featureGuard("badge", { writes: false })) {
    return Response.json({ status: "unavailable" }, { status: 503, headers: { ...CORS, "Cache-Control": "no-store" } });
  }
  const { slug } = await params;
  const host = callerHost(req);
  const result = await cached(`badge:${slug}|${host ?? ""}`, TTL_MS, () => badgeStatus(slug, host));
  return Response.json(result, {
    status: result.status === "not_found" ? 404 : 200,
    headers: { ...CORS, "Cache-Control": CACHE },
  });
}

export function OPTIONS() {
  return new Response(null, { headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET" } });
}
