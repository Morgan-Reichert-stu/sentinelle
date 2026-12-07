import "server-only";
import { env } from "@/lib/env";
import { lookupRegistry } from "@/core/network/registry-data";
import { cached, getJson } from "./cache";
import { looksLikeSiren } from "@/lib/siren";

/**
 * DIRIGEANTS INSCRITS AU REGISTRE NATIONAL DES ENTREPRISES (RNE)
 * Source : API « Recherche d'entreprises » (recherche-entreprises.api.gouv.fr, sans clé),
 * qui expose les dirigeants du RNE. Rien n'est stocké : on compare puis on oublie.
 * Entreprises fictives de la démo : registre de démonstration.
 */
export type Representative = { name: string; role: string | null };
type Api = { results?: { siren: string; dirigeants?: { type_dirigeant?: string; nom?: string; prenoms?: string; qualite?: string }[] }[] };

export async function registryRepresentatives(siren: string): Promise<{ list: Representative[]; source: "demo" | "rne" } | null> {
  const demo = env.DEMO_MODE ? lookupRegistry(siren) : null;
  if (demo) return { list: demo.representatives.map((name) => ({ name, role: `Représentant légal (${demo.legalForm})` })), source: "demo" };
  if (!looksLikeSiren(siren)) return null;
  const data = await cached(`rne:${siren}`, 6 * 3600_000, () => getJson<Api>(`https://recherche-entreprises.api.gouv.fr/search?q=${siren}&per_page=1`, 4000));
  const r = data?.results?.find((x) => x.siren === siren);
  if (!r) return env.DEMO_MODE ? { list: [], source: "rne" } : null;
  const list = (r.dirigeants ?? [])
    .filter((d) => d.type_dirigeant === "personne physique" && d.nom)
    .map((d) => ({ name: `${d.prenoms ?? ""} ${d.nom}`.trim(), role: d.qualite ?? null }));
  return { list, source: "rne" };
}

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z ]/g, " ").split(/\s+/).filter(Boolean);

/** « Jean Dupont » correspond à « JEAN PAUL DUPONT » : même nom de famille et un prénom commun. */
export function matchRepresentative(declared: string, list: Representative[]): Representative | null {
  const d = norm(declared);
  if (d.length < 2) return null;
  return (
    list.find((r) => {
      const t = norm(r.name);
      const last = t[t.length - 1];
      return d.includes(last) && d.some((w) => w !== last && t.includes(w));
    }) ?? null
  );
}
