import "server-only";
import { lookupRegistry } from "@/core/network/registry-data";
import { createAdminClient } from "@/lib/supabase/admin";
import { env } from "@/lib/env";
import { cached, getJson } from "./cache";
import { vatFromSiren } from "./vat";

/**
 * AUTOCOMPLÉTION D'ENTREPRISE (nom ou SIREN)
 *  1. entreprises fictives de la démo ;
 *  2. annuaire importé (`directory_companies`) ;
 *  3. API officielle « Recherche d'entreprises » (recherche-entreprises.api.gouv.fr, sans clé),
 *     pour couvrir toute la France. Aucun dirigeant n'est renvoyé (minimisation).
 */
export type CompanySuggestion = { siren: string; name: string; address: string; city: string; vat: string; activity: string | null; source: "demo" | "annuaire" | "registre" };

type ApiResult = { results?: { siren: string; nom_complet: string; activite_principale?: string; siege?: { adresse?: string; libelle_commune?: string; code_postal?: string }; etat_administratif?: string }[] };

const DEMO_SIRENS = ["912345675", "812456788", "833123458", "792456121", "841339716", "904123577", "881234561", "793456120"];

export async function suggestCompanies(raw: string): Promise<CompanySuggestion[]> {
  const q = raw.trim();
  if (q.length < 3) return [];
  const digits = q.replace(/\s/g, "");
  const isSiren = /^\d{3,9}$/.test(digits);
  const out: CompanySuggestion[] = [];
  const push = (s: CompanySuggestion) => { if (!out.some((o) => o.siren === s.siren)) out.push(s); };

  // 1. Démo (instance de démonstration uniquement)
  const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  for (const siren of env.DEMO_MODE ? DEMO_SIRENS : []) {
    const e = lookupRegistry(siren)!;
    if (isSiren ? siren.startsWith(digits) : norm(e.name).includes(norm(q))) {
      push({ siren, name: e.name, address: e.address, city: e.address.split(/\d{5}\s/)[1] ?? "", vat: vatFromSiren(siren), activity: e.activity, source: "demo" });
    }
  }

  // 2. Annuaire importé
  const db = createAdminClient();
  const base = db.from("directory_companies").select("siren, name, address, city").limit(6);
  const { data } = isSiren ? await base.like("siren", `${digits}%`) : await base.ilike("name", `%${q.replace(/[%_]/g, "")}%`);
  for (const c of data ?? []) push({ siren: c.siren, name: c.name, address: c.address ?? "", city: c.city ?? "", vat: vatFromSiren(c.siren), activity: null, source: "annuaire" });

  // 3. Registre national (API officielle) si peu de résultats
  if (out.length < 6 && (!isSiren || digits.length === 9)) {
    const api = await cached(`company:${q.toLowerCase()}`, 10 * 60_000, () =>
      getJson<ApiResult>(`https://recherche-entreprises.api.gouv.fr/search?q=${encodeURIComponent(q)}&per_page=6&etat_administratif=A`, 2500),
    );
    for (const r of api?.results ?? []) {
      if (env.DEMO_MODE && DEMO_SIRENS.includes(r.siren)) continue; // les fiches fictives de la démo priment
      push({ siren: r.siren, name: r.nom_complet, address: r.siege?.adresse ?? "", city: r.siege?.libelle_commune ?? "", vat: vatFromSiren(r.siren), activity: r.activite_principale ?? null, source: "registre" });
    }
  }
  return out.slice(0, 8);
}
