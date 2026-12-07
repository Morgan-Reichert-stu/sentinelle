import "server-only";
import { lookupRegistry, type RegistryEntry } from "@/core/network/registry-data";
import { createAdminClient } from "@/lib/supabase/admin";
import { env } from "@/lib/env";
import { cached, getJson } from "@/core/lookups/cache";
import { legalFormLabel, sectionLabel } from "./labels";

/**
 * ANNUAIRE DES ENTREPRISES
 *  - registre de démonstration (entreprises fictives) en premier ;
 *  - puis la base Sirene importée (données publiques INSEE, `pnpm directory:import`) ;
 *  - sinon le registre national en direct (API « Recherche d'entreprises », sans clé).
 * Une fiche est « revendiquée » dès qu'une organisation Sentinelle porte ce SIREN.
 */
export type CompanyRecord = RegistryEntry & { source: "demo" | "sirene"; closed?: boolean };

type ApiCompany = { siren: string; nom_complet: string; nature_juridique?: string; activite_principale?: string; section_activite_principale?: string; date_creation?: string; etat_administratif?: string; siege?: { adresse?: string } };

export async function lookupCompanyRecord(siren: string): Promise<CompanyRecord | null> {
  const demo = env.DEMO_MODE ? lookupRegistry(siren) : null;
  if (demo) return { ...demo, source: "demo" };
  const { data: c } = await createAdminClient().from("directory_companies").select("*").eq("siren", siren).maybeSingle();
  if (!c) {
    // Registre national en direct : toute la France, y compris les entreprises fermées (pour pouvoir le dire)
    const api = await cached(`siren:${siren}`, 6 * 3600_000, () => getJson<{ results?: ApiCompany[] }>(`https://recherche-entreprises.api.gouv.fr/search?q=${siren}&per_page=3`, 4000));
    const r = api?.results?.find((x) => x.siren === siren);
    if (!r) {
      // Secours : base Sirene de l'INSEE (API indisponible ou entreprise pas encore publiée)
      const { sireneCompany } = await import("@/core/lookups/sirene");
      const i = await sireneCompany(siren);
      if (!i) return null;
      return { siren, name: i.name, legalForm: i.legalForm, address: i.address, activity: i.nafCode ? `NAF ${i.nafCode}` : "—", createdOn: i.createdOn, representatives: [], source: "sirene", closed: i.closed };
    }
    return {
      siren,
      name: r.nom_complet,
      legalForm: legalFormLabel(r.nature_juridique ?? null),
      address: r.siege?.adresse ?? "",
      activity: `${sectionLabel(r.section_activite_principale ?? null)}${r.activite_principale ? ` (NAF ${r.activite_principale})` : ""}`,
      createdOn: r.date_creation ?? "",
      representatives: [],
      source: "sirene",
      closed: r.etat_administratif === "C",
    };
  }
  return {
    siren: c.siren,
    name: c.name,
    legalForm: legalFormLabel(c.legal_form_code),
    address: c.address ?? "",
    activity: `${sectionLabel(c.naf_section)}${c.naf_code ? ` (NAF ${c.naf_code})` : ""}`,
    createdOn: c.created_on ?? "",
    representatives: [], // non stockés (minimisation) : vérifiés en direct au registre lors de la certification
    source: "sirene",
  };
}

export type DirectoryHit = {
  siren: string;
  name: string;
  legalForm: string;
  city: string | null;
  postalCode: string | null;
  activity: string;
  sizeCategory: string | null;
  member: { slug: string | null; level: number; name: string } | null;
};

/** Recherche par nom, SIREN ou domaine. Les entreprises membres du réseau sortent en premier. */
export async function searchDirectory(raw: string, limit = 30): Promise<DirectoryHit[]> {
  const q = raw.trim();
  if (q.length < 2) return [];
  const db = createAdminClient();
  const digits = q.replace(/\s/g, "");

  // Domaine certifié → entreprise du réseau
  let sirens: string[] = [];
  if (/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(q)) {
    const { data: ch } = await db.from("org_channels").select("organization_id").eq("kind", "domain").eq("status", "verified").ilike("value", q.toLowerCase().replace(/^www\./, ""));
    const ids = (ch ?? []).map((c) => c.organization_id);
    if (ids.length) sirens = ((await db.from("organizations").select("siren").in("id", ids)).data ?? []).map((o) => o.siren!).filter(Boolean);
  }

  const query = db.from("directory_companies").select("siren, name, legal_form_code, city, postal_code, naf_section, naf_code, size_category").limit(limit);
  const { data: rows } = /^\d{9}$/.test(digits)
    ? await query.eq("siren", digits)
    : sirens.length
      ? await query.in("siren", sirens)
      : await query.ilike("name", `%${q.replace(/[%_]/g, "")}%`).order("name");

  // Organisations du réseau (y compris les entreprises fictives de la démo)
  const orgQuery = db.from("organizations").select("name, siren, slug, certification_level, address").not("siren", "is", null);
  const { data: orgs } = /^\d{9}$/.test(digits)
    ? await orgQuery.eq("siren", digits)
    : sirens.length
      ? await orgQuery.in("siren", sirens)
      : await orgQuery.ilike("name", `%${q.replace(/[%_]/g, "")}%`).limit(10);
  const bySiren = new Map((orgs ?? []).map((o) => [o.siren!, o]));
  const { data: claimed } = rows?.length ? await db.from("organizations").select("name, siren, slug, certification_level").in("siren", rows.map((r) => r.siren)) : { data: [] };
  for (const o of claimed ?? []) if (o.siren) bySiren.set(o.siren, { ...o, siren: o.siren, address: null });

  const hits: DirectoryHit[] = (rows ?? []).map((r) => {
    const o = bySiren.get(r.siren);
    return {
      siren: r.siren,
      name: r.name,
      legalForm: legalFormLabel(r.legal_form_code),
      city: r.city,
      postalCode: r.postal_code,
      activity: sectionLabel(r.naf_section),
      sizeCategory: r.size_category,
      member: o ? { slug: o.slug, level: o.certification_level, name: o.name } : null,
    };
  });
  // Membres du réseau absents de l'import (ex. entreprises fictives de la démo)
  for (const o of orgs ?? []) {
    if (hits.some((h) => h.siren === o.siren)) continue;
    const demo = lookupRegistry(o.siren!);
    hits.push({
      siren: o.siren!,
      name: o.name,
      legalForm: demo?.legalForm ?? "—",
      city: demo?.address.split(" ").slice(-1)[0] ?? null,
      postalCode: demo?.address.match(/\b\d{5}\b/)?.[0] ?? null,
      activity: demo?.activity ?? "—",
      sizeCategory: null,
      member: { slug: o.slug, level: o.certification_level, name: o.name },
    });
  }
  return hits.sort((a, b) => Number(!!b.member) - Number(!!a.member) || (b.member?.level ?? 0) - (a.member?.level ?? 0));
}

export async function directoryStats() {
  const db = createAdminClient();
  const [{ count }, { data: last }, { count: members }] = await Promise.all([
    db.from("directory_companies").select("*", { count: "exact", head: true }),
    db.from("directory_companies").select("imported_at").order("imported_at", { ascending: false }).limit(1).maybeSingle(),
    db.from("organizations").select("*", { count: "exact", head: true }).gte("certification_level", 1),
  ]);
  return { companies: count ?? 0, importedAt: last?.imported_at ?? null, certified: members ?? 0 };
}
