import "server-only";
import { env } from "@/lib/env";
import { lookupRegistry } from "@/core/network/registry-data";
import { cached, getJson } from "./cache";

/**
 * ANNONCES LÉGALES — BODACC (Bulletin officiel des annonces civiles et commerciales),
 * open data de la DILA, sans clé. Ce qui compte pour la fraude au virement :
 *  - procédure collective (redressement, liquidation) : un fournisseur en difficulté,
 *    ou un fraudeur qui en profite (« nos comptes ont changé suite à la reprise ») ;
 *  - radiation : l'entreprise n'existe plus ;
 *  - modification récente (dirigeant, siège) : contexte typique des faux changements de RIB.
 */
export type LegalNotice = { kind: "collective" | "radiation" | "modification" | "other"; label: string; date: string; detail: string | null };
export type LegalStatus = { notices: LegalNotice[]; severity: "none" | "info" | "warning" | "danger"; summary: string | null; simulated: boolean };

const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10);

// Entreprises fictives de la démo : annonces simulées (aucune requête sur ces SIREN)
const DEMO: Record<string, () => LegalNotice[]> = {
  "792456121": () => [{ kind: "collective", label: "Procédure collective", date: daysAgo(48), detail: "Jugement d'ouverture d'une procédure de redressement judiciaire" }],
  "841339716": () => [{ kind: "modification", label: "Modification", date: daysAgo(12), detail: "Changement de gérant" }],
  "812456788": () => [],
  "833123458": () => [],
  "912345675": () => [],
};

type Bodacc = { results?: { familleavis?: string; familleavis_lib?: string; dateparution?: string; jugement?: string | null; modificationsgenerales?: string | null }[] };

function parse(raw: string | null | undefined, key: string): string | null {
  if (!raw) return null;
  try {
    return (JSON.parse(raw) as Record<string, string>)[key] ?? null;
  } catch {
    return null;
  }
}

function assess(notices: LegalNotice[], simulated: boolean): LegalStatus {
  const recent = (n: LegalNotice, days: number) => Date.now() - new Date(n.date).getTime() < days * 86_400_000;
  const radiation = notices.find((n) => n.kind === "radiation");
  const collective = notices.find((n) => n.kind === "collective" && recent(n, 730));
  const change = notices.find((n) => n.kind === "modification" && recent(n, 90));
  if (radiation) return { notices, severity: "danger", summary: `Entreprise radiée (annonce du ${fr(radiation.date)})`, simulated };
  if (collective) {
    const closed = /cl[ôo]ture/i.test(collective.detail ?? "");
    if (!closed) return { notices, severity: "warning", summary: `${collective.detail ?? "Procédure collective"} (${fr(collective.date)})`, simulated };
  }
  if (change) return { notices, severity: "info", summary: `${change.detail ?? "Modification"} il y a ${Math.round((Date.now() - new Date(change.date).getTime()) / 86_400_000)} jours`, simulated };
  return { notices, severity: "none", summary: null, simulated };
}
const fr = (d: string) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });

export async function legalStatus(siren: string | null | undefined): Promise<LegalStatus | null> {
  if (!siren || !/^\d{9}$/.test(siren)) return null;
  if (env.DEMO_MODE && DEMO[siren]) return assess(DEMO[siren](), true);
  // Toute autre entreprise fictive du registre de démo : jamais de requête (son SIREN peut appartenir à une vraie entreprise)
  if (env.DEMO_MODE && lookupRegistry(siren)) return assess([], true);
  return cached(`bodacc:${siren}`, 6 * 3600_000, async () => {
    const url =
      "https://bodacc-datadila.opendatasoft.com/api/explore/v2.1/catalog/datasets/annonces-commerciales/records?" +
      new URLSearchParams({ where: `registre="${siren}"`, select: "familleavis,familleavis_lib,dateparution,jugement,modificationsgenerales", order_by: "dateparution desc", limit: "10" });
    const data = await getJson<Bodacc>(url, 3500);
    if (!data) return null;
    const notices: LegalNotice[] = (data.results ?? []).map((r) => {
      const kind = r.familleavis === "collective" ? "collective" : r.familleavis === "radiation" ? "radiation" : r.familleavis === "modification" ? "modification" : "other";
      const detail = kind === "collective" ? parse(r.jugement, "nature") : kind === "modification" ? parse(r.modificationsgenerales, "descriptif") : null;
      return { kind, label: r.familleavis_lib ?? "Annonce", date: r.dateparution ?? "", detail };
    });
    return assess(notices, false);
  });
}
