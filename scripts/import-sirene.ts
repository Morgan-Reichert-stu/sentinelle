/**
 * IMPORT DE L'ANNUAIRE — base Sirene (INSEE) via l'API publique « Recherche
 * d'entreprises » (recherche-entreprises.api.gouv.fr, gratuite, sans clé).
 *
 *   pnpm directory:import                       # Rhône + Isère, PME, 20 pages chacun
 *   pnpm directory:import --dep 69,01 --pages 40 --category PME,ETI
 *
 * Règles (minimisation RGPD) :
 *  - personnes morales uniquement (pas d'entrepreneurs individuels : leur nom est une personne) ;
 *  - unités diffusibles uniquement (statut_diffusion = O) et actives ;
 *  - aucun dirigeant stocké.
 * Respect du service : ≤ 4 requêtes / seconde, pause et reprise sur 429.
 * Production : remplacer par le fichier stock Sirene (data.gouv.fr) + mises à jour quotidiennes.
 */
import { createClient } from "@supabase/supabase-js";

const API = "https://recherche-entreprises.api.gouv.fr/search";
const arg = (name: string, fallback: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
};
const DEPS = arg("dep", "69,38").split(",");
const PAGES = Number(arg("pages", "20"));
const CATEGORIES = arg("category", "PME").split(",");

// SIREN des entreprises FICTIVES de la démo : jamais remplacés par une entreprise réelle
const DEMO_SIRENS = new Set(["912345675", "812456788", "833123458", "792456121", "841339716", "904123577", "881234561", "793456120"]);

type ApiCompany = {
  siren: string;
  nom_raison_sociale: string | null;
  nom_complet: string;
  nature_juridique: string | null;
  activite_principale: string | null;
  section_activite_principale: string | null;
  categorie_entreprise: string | null;
  tranche_effectif_salarie: string | null;
  date_creation: string | null;
  date_mise_a_jour_insee: string | null;
  etat_administratif: string;
  statut_diffusion?: string;
  siege: { adresse: string | null; code_postal: string | null; libelle_commune: string | null; departement: string | null } | null;
};

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function fetchPage(params: Record<string, string>, attempt = 0): Promise<{ results: ApiCompany[]; total_pages: number }> {
  const url = `${API}?${new URLSearchParams(params)}`;
  const res = await fetch(url, { headers: { "User-Agent": "sentinelle-annuaire/1.0", Accept: "application/json" } });
  if (res.status === 429 && attempt < 5) {
    await sleep(2000 * (attempt + 1));
    return fetchPage(params, attempt + 1);
  }
  if (!res.ok) throw new Error(`API ${res.status} sur ${url}`);
  return res.json();
}

const toRow = (c: ApiCompany) => ({
  siren: c.siren,
  name: (c.nom_raison_sociale ?? c.nom_complet).trim(),
  legal_form_code: c.nature_juridique,
  naf_code: c.activite_principale,
  naf_section: c.section_activite_principale,
  address: c.siege?.adresse ?? null,
  postal_code: c.siege?.code_postal ?? null,
  city: c.siege?.libelle_commune ?? null,
  department: c.siege?.departement ?? null,
  created_on: c.date_creation,
  size_category: c.categorie_entreprise,
  employees_band: c.tranche_effectif_salarie,
  source_updated_at: c.date_mise_a_jour_insee,
  imported_at: new Date().toISOString(),
});

async function main() {
  let kept = 0;
  let skipped = 0;
  for (const dep of DEPS) {
    for (const category of CATEGORIES) {
      for (let page = 1; page <= PAGES; page++) {
        const { results, total_pages } = await fetchPage({ departement: dep, categorie_entreprise: category, etat_administratif: "A", per_page: "25", page: String(page) });
        const rows = results
          .filter((c) => {
            const ok = c.etat_administratif === "A" && (c.statut_diffusion ?? "O") === "O" && !!c.nature_juridique && !c.nature_juridique.startsWith("1") && !DEMO_SIRENS.has(c.siren);
            if (!ok) skipped++;
            return ok;
          })
          .map(toRow);
        if (rows.length) {
          const { error } = await db.from("directory_companies").upsert(rows, { onConflict: "siren" });
          if (error) throw new Error(error.message);
          kept += rows.length;
        }
        process.stdout.write(`\r📥 ${dep} · ${category} · page ${page}/${Math.min(PAGES, total_pages)} — ${kept} entreprises`);
        if (page >= total_pages) break;
        await sleep(260); // ≤ 4 requêtes / seconde
      }
    }
  }
  const { count } = await db.from("directory_companies").select("*", { count: "exact", head: true });
  console.log(`\n✅ ${kept} entreprises importées ou mises à jour (${skipped} écartées : non diffusibles, entrepreneurs individuels ou fermées). Annuaire : ${count} entreprises.`);
}

main().catch((e) => {
  console.error("\n❌", e.message);
  process.exit(1);
});
