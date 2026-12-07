import "server-only";

/**
 * Petit cache mémoire (par instance) pour ménager les API publiques et rester rapide.
 * Limite connue : sur un hébergement serverless, chaque instance a le sien (voir docs/CODEMAP.md §6) ;
 * avant la production à grande échelle, passer à un cache partagé (table Postgres ou Redis).
 */
const MAX_ENTRIES = 2000;
const store = new Map<string, { at: number; value: unknown }>();
/** Requêtes en cours : deux demandes identiques simultanées ne déclenchent qu'un seul appel. */
const inflight = new Map<string, Promise<unknown>>();

export async function cached<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<T> {
  const hit = store.get(key);
  if (hit && Date.now() - hit.at < ttlMs) return hit.value as T;
  if (hit) store.delete(key); // expiré

  const pending = inflight.get(key);
  if (pending) return pending as Promise<T>;

  const p = (async () => {
    try {
      const value = await load();
      // Une API indisponible (null) n'est pas mise en cache : on réessaiera à la prochaine demande
      if (value != null) {
        store.set(key, { at: Date.now(), value });
        if (store.size > MAX_ENTRIES) store.delete(store.keys().next().value!);
      }
      return value;
    } finally {
      inflight.delete(key);
    }
  })();
  inflight.set(key, p);
  return p;
}

/** Appel JSON avec délai court : une API publique lente ne doit jamais bloquer l'analyse. */
export async function getJson<T>(url: string, timeoutMs = 3000, headers: Record<string, string> = {}): Promise<T | null> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs), headers: { accept: "application/json", ...headers } });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}
