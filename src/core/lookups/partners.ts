import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { cached, getJson } from "./cache";

/**
 * AUTOCOMPLÉTION « Qui est votre banque, votre cabinet ou votre assureur ? » (liste d'attente).
 *  1. partenaires Sentinelle AGRÉÉS (organizations.kind ≠ company, partner_status = approved) : ils peuvent
 *     inscrire l'entreprise tout de suite ;
 *  2. établissements du registre national (API « Recherche d'entreprises », sans clé) filtrés sur les codes
 *     d'activité banque (64.19Z), expertise comptable (69.20Z), assurance (65.12Z) et courtage (66.22Z) :
 *     pas encore partenaires, Sentinelle les contactera.
 * On renvoie le nom, la ville et le type : jamais de personne (pas de conseiller).
 */
export type PartnerKindHint = "bank" | "accountant" | "insurer";
export type PartnerSuggestion = { siren: string | null; name: string; city: string; kind: PartnerKindHint; partner: boolean };

const NAF: Record<string, PartnerKindHint> = { "64.19Z": "bank", "69.20Z": "accountant", "65.12Z": "insurer", "66.22Z": "insurer" };

type ApiResult = {
  results?: {
    siren: string;
    nom_complet: string;
    activite_principale?: string;
    nature_juridique?: string;
    siege?: { libelle_commune?: string };
    matching_etablissements?: { libelle_commune?: string; etat_administratif?: string }[];
  }[];
};

const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const title = (s: string) => s.toLowerCase().replace(/(^|[\s'’(-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase());

export async function suggestPartners(raw: string): Promise<PartnerSuggestion[]> {
  const q = raw.trim().replace(/\s+/g, " ");
  if (q.length < 3) return [];
  const words = fold(q).split(/[\s,]+/).filter((w) => w.length >= 2);
  const out: PartnerSuggestion[] = [];

  // 1. Partenaires agréés : chaque mot (hors ville) doit apparaître dans le nom
  const db = createAdminClient();
  const longest = [...words].sort((a, b) => b.length - a.length)[0] ?? "";
  const { data: partners } = await db
    .from("organizations")
    .select("siren, name, kind")
    .neq("kind", "company")
    .eq("partner_status", "approved")
    .ilike("name", `%${longest.replace(/[%_]/g, "")}%`)
    .limit(10);
  const sirens = (partners ?? []).map((p) => p.siren).filter((s): s is string => !!s);
  const { data: dir } = sirens.length ? await db.from("directory_companies").select("siren, city").in("siren", sirens) : { data: [] };
  const cityOf = new Map((dir ?? []).map((d) => [d.siren, d.city ?? ""]));
  for (const p of partners ?? []) {
    const name = fold(p.name);
    if (!words.some((w) => name.includes(w))) continue;
    out.push({ siren: p.siren, name: p.name, city: cityOf.get(p.siren ?? "") ?? "", kind: (p.kind === "company" ? "bank" : p.kind) as PartnerKindHint, partner: true });
  }

  // 2. Registre national : agences et cabinets (la ville tapée oriente vers l'établissement local)
  const api = await cached(`partner:${fold(q)}`, 10 * 60_000, () =>
    getJson<ApiResult>(
      `https://recherche-entreprises.api.gouv.fr/search?q=${encodeURIComponent(q)}&activite_principale=${Object.keys(NAF).join(",")}&per_page=15&etat_administratif=A`,
      2500,
    ),
  );
  for (const r of api?.results ?? []) {
    if (out.some((o) => o.siren === r.siren)) continue;
    // Personnes physiques (entrepreneurs individuels, agents en nom propre) exclues : jamais de nom de personne
    if (!r.nature_juridique || r.nature_juridique.startsWith("1")) continue;
    const local = r.matching_etablissements?.find((e) => e.etat_administratif !== "F" && e.libelle_commune && words.includes(fold(e.libelle_commune)));
    const city = local?.libelle_commune ?? r.siege?.libelle_commune ?? "";
    out.push({ siren: r.siren, name: title(r.nom_complet), city: title(city), kind: NAF[r.activite_principale ?? ""] ?? "bank", partner: false });
  }
  return out.slice(0, 8);
}
