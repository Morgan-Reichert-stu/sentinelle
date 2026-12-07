import "server-only";
import { env } from "@/lib/env";
import { legalFormLabel } from "@/core/directory/labels";
import { cached, getJson } from "./cache";
import { looksLikeSiren } from "@/lib/siren";

/**
 * API SIRENE DE L'INSEE (source d'origine des SIREN), en SECOURS de l'API « Recherche d'entreprises »
 * quand celle-ci ne répond pas ou ne connaît pas encore une entreprise très récente.
 * Clé gratuite (portail-api.insee.fr), 30 requêtes par minute : appelée seulement à l'inscription et à la certification.
 * Aucun dirigeant n'est disponible ici (ils viennent du RNE).
 */
const BASE = "https://api.insee.fr/api-sirene/3.11";

type Periode = { dateFin: string | null; etatAdministratifUniteLegale?: string; denominationUniteLegale?: string | null; nomUniteLegale?: string | null; categorieJuridiqueUniteLegale?: string; activitePrincipaleUniteLegale?: string | null; nicSiegeUniteLegale?: string };
type UniteLegale = { uniteLegale?: { siren: string; dateCreationUniteLegale?: string | null; prenom1UniteLegale?: string | null; periodesUniteLegale?: Periode[] } };
type Etablissement = { etablissement?: { adresseEtablissement?: Record<string, string | null> } };

export type SireneCompany = { siren: string; name: string; legalForm: string; address: string; nafCode: string | null; createdOn: string; closed: boolean };

const get = <T>(path: string) => getJson<T>(`${BASE}${path}`, 4000, { "X-INSEE-Api-Key-Integration": env.INSEE_API_KEY });

export async function sireneCompany(siren: string): Promise<SireneCompany | null> {
  if (!env.INSEE_API_KEY || !looksLikeSiren(siren)) return null;
  return cached(`insee:${siren}`, 6 * 3600_000, async () => {
    const r = await get<UniteLegale>(`/siren/${siren}`);
    const u = r?.uniteLegale;
    const p = u?.periodesUniteLegale?.find((x) => x.dateFin === null) ?? u?.periodesUniteLegale?.[0];
    if (!u || !p) return null;
    // Adresse du siège : établissement SIREN + NIC du siège
    let address = "";
    if (p.nicSiegeUniteLegale) {
      const e = await get<Etablissement>(`/siret/${siren}${p.nicSiegeUniteLegale}`);
      const a = e?.etablissement?.adresseEtablissement ?? {};
      address = [a.numeroVoieEtablissement, a.typeVoieEtablissement, a.libelleVoieEtablissement].filter(Boolean).join(" ");
      const city = [a.codePostalEtablissement, a.libelleCommuneEtablissement].filter(Boolean).join(" ");
      address = [address, city].filter(Boolean).join(", ");
    }
    const name = p.denominationUniteLegale || [u.prenom1UniteLegale, p.nomUniteLegale].filter(Boolean).join(" ") || `SIREN ${siren}`;
    return {
      siren,
      name,
      legalForm: legalFormLabel(p.categorieJuridiqueUniteLegale ?? null),
      address,
      nafCode: p.activitePrincipaleUniteLegale ?? null,
      createdOn: u.dateCreationUniteLegale ?? "",
      closed: p.etatAdministratifUniteLegale === "C",
    };
  });
}
