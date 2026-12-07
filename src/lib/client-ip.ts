/**
 * Adresse IP du visiteur lue dans les en-têtes posés par l'hébergeur :
 * première adresse de `x-forwarded-for` (réécrit par Vercel), sinon `x-real-ip`,
 * sinon « local » (développement). Fonction pure : utilisable dans une route
 * (`req.headers`) comme avec `headers()` de Next.
 */
export function ipFromHeaders(h: Pick<Headers, "get">): string {
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip")?.trim() || "local";
}
