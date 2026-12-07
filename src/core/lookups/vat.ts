import "server-only";
import { cached, getJson } from "./cache";

/** N° de TVA intracommunautaire français : FR + clé + SIREN (clé = (12 + 3 × (SIREN mod 97)) mod 97). */
export function vatFromSiren(siren: string): string {
  const n = Number(siren);
  const key = (12 + 3 * (n % 97)) % 97;
  return `FR${String(key).padStart(2, "0")}${siren}`;
}

export type VatCheck = { vat: string; status: "valid" | "invalid" | "unavailable"; name: string | null };
type Vies = { isValid?: boolean; name?: string; userError?: string };

/**
 * Vérification au registre européen VIES (Commission européenne, sans clé).
 * Le service est parfois saturé : on le dit plutôt que d'inventer une réponse.
 */
export async function checkVat(siren: string): Promise<VatCheck> {
  const vat = vatFromSiren(siren);
  return cached(`vat:${vat}`, 24 * 3600_000, async () => {
    const r = await getJson<Vies>(`https://ec.europa.eu/taxation_customs/vies/rest-api/ms/FR/vat/${vat.slice(2)}`, 4000);
    if (!r || (r.userError && r.userError !== "VALID" && r.userError !== "INVALID")) return { vat, status: "unavailable" as const, name: null };
    return { vat, status: r.isValid ? ("valid" as const) : ("invalid" as const), name: r.name && r.name !== "---" ? r.name : null };
  });
}
