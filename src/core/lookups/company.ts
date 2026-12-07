import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { cached, getJson } from "./cache";
import { vatFromSiren } from "./vat";

/**
 * AUTOCOMPLÉTION D'ENTREPRISE (nom ou SIREN)
 *  1. annuaire importé (`directory_companies`) ;
 *  2. API officielle « Recherche d'entreprises » (recherche-entreprises.api.gouv.fr, sans clé),
 *     pour couvrir toute la France. Aucun dirigeant n'est renvoyé (minimisation).
 */
export type CompanySuggestion = { siren: string; name: string; address: string; city: string; vat: string; activity: string | null; source: "annuaire" | "registre" };

type ApiResult = { results?: { siren: string; nom_complet: string; activite_principale?: string; siege?: { adresse?: string; libelle_commune?: string; code_postal?: string }; etat_administratif?: string }[] };

export async function suggestCompanies(raw: string): Promise<CompanySuggestion[]> {
  const q = raw.trim();
  if (q.length < 3) return [];
  const digits = q.replace(/\s/g, "");
  const isSiren = /^\d{3,9}$/.test(digits);
  const out: CompanySuggestion[] = [];
  const push = (s: CompanySuggestion) => { if (!out.some((o) => o.siren === s.siren)) out.push(s); };

  // 1. Annuaire importé
  const db = createAdminClient();
  const base = db.from("directory_companies").select("siren, name, address, city").limit(6);
  const { data } = isSiren ? await base.like("siren", `${digits}%`) : await base.ilike("name", `%${q.replace(/[%_]/g, "")}%`);
  for (const c of data ?? []) push({ siren: c.siren, name: c.name, address: c.address ?? "", city: c.city ?? "", vat: vatFromSiren(c.siren), activity: null, source: "annuaire" });

  // 2. Registre national (API officielle) si peu de résultats
  if (out.length < 6 && (!isSiren || digits.length === 9)) {
    const api = await cached(`company:${q.toLowerCase()}`, 10 * 60_000, () =>
      getJson<ApiResult>(`https://recherche-entreprises.api.gouv.fr/search?q=${encodeURIComponent(q)}&per_page=6&etat_administratif=A`, 2500),
    );
    for (const r of api?.results ?? []) {
      push({ siren: r.siren, name: r.nom_complet, address: r.siege?.adresse ?? "", city: r.siege?.libelle_commune ?? "", vat: vatFromSiren(r.siren), activity: r.activite_principale ?? null, source: "registre" });
    }
  }
  return out.slice(0, 8);
}
