import "server-only";
import { cached, getJson } from "./cache";
import { looksLikeSiren } from "@/lib/siren";
import { fullDate } from "@/lib/format";

/**
 * ANNONCES LÉGALES — BODACC (Bulletin officiel des annonces civiles et commerciales),
 * open data de la DILA, sans clé. Ce qui compte pour la fraude au virement :
 *  - procédure collective (redressement, liquidation) : un fournisseur en difficulté,
 *    ou un fraudeur qui en profite (« nos comptes ont changé suite à la reprise ») ;
 *  - radiation : l'entreprise n'existe plus ;
 *  - modification récente (dirigeant, siège) : contexte typique des faux changements de RIB.
 */
export type LegalNotice = { kind: "collective" | "radiation" | "modification" | "other"; label: string; date: string; detail: string | null };
export type LegalStatus = { notices: LegalNotice[]; severity: "none" | "info" | "warning" | "danger"; summary: string | null };

type Bodacc = { results?: { familleavis?: string; familleavis_lib?: string; dateparution?: string; jugement?: string | null; modificationsgenerales?: string | null }[] };

function parse(raw: string | null | undefined, key: string): string | null {
  if (!raw) return null;
  try {
    return (JSON.parse(raw) as Record<string, string>)[key] ?? null;
  } catch {
    return null;
  }
}

function assess(notices: LegalNotice[]): LegalStatus {
  const recent = (n: LegalNotice, days: number) => Date.now() - new Date(n.date).getTime() < days * 86_400_000;
  const radiation = notices.find((n) => n.kind === "radiation");
  const collective = notices.find((n) => n.kind === "collective" && recent(n, 730));
  const change = notices.find((n) => n.kind === "modification" && recent(n, 90));
  if (radiation) return { notices, severity: "danger", summary: `Entreprise radiée (annonce du ${fr(radiation.date)})` };
  if (collective) {
    const closed = /cl[ôo]ture/i.test(collective.detail ?? "");
    if (!closed) return { notices, severity: "warning", summary: `${collective.detail ?? "Procédure collective"} (${fr(collective.date)})` };
  }
  if (change) return { notices, severity: "info", summary: `${change.detail ?? "Modification"} il y a ${Math.round((Date.now() - new Date(change.date).getTime()) / 86_400_000)} jours` };
  return { notices, severity: "none", summary: null };
}
const fr = fullDate;

export async function legalStatus(siren: string | null | undefined): Promise<LegalStatus | null> {
  if (!looksLikeSiren(siren)) return null;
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
    return assess(notices);
  });
}
