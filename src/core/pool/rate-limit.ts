/**
 * Limite simple en mémoire (une instance) pour les routes publiques de démo.
 * Production : un stockage partagé (voir docs/DATABASE.md §9).
 */
export function createLimiter(max: number, windowMs = 60_000) {
  const hits = new Map<string, { n: number; at: number }>();
  return (key: string, now = Date.now()) => {
    const h = hits.get(key);
    if (!h || now - h.at > windowMs) {
      hits.set(key, { n: 1, at: now });
      if (hits.size > 5000) hits.clear();
      return false;
    }
    return ++h.n > max;
  };
}

export const clientIp = (h: Headers) => h.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
