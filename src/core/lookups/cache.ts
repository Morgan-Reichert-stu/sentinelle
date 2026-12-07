import "server-only";

/** Petit cache mémoire (par instance) pour ménager les API publiques et rester rapide. */
const store = new Map<string, { at: number; value: unknown }>();

export async function cached<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<T> {
  const hit = store.get(key);
  if (hit && Date.now() - hit.at < ttlMs) return hit.value as T;
  const value = await load();
  // Une API indisponible (null) n'est pas mise en cache : on réessaiera à la prochaine demande
  if (value == null) return value;
  store.set(key, { at: Date.now(), value });
  if (store.size > 2000) store.delete(store.keys().next().value!);
  return value;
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
