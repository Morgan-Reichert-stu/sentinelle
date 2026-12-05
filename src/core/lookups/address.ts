import "server-only";
import { cached, getJson } from "./cache";

/**
 * AUTOCOMPLÉTION D'ADRESSE — Base Adresse Nationale, servie par la Géoplateforme de l'IGN
 * (data.geopf.fr/geocodage, sans clé). Adresses normalisées : code postal et commune fiables.
 */
export type AddressSuggestion = { label: string; postcode: string; city: string };
type Geo = { features?: { properties: { label: string; postcode?: string; city?: string } }[] };

export async function suggestAddresses(raw: string): Promise<AddressSuggestion[]> {
  const q = raw.trim();
  if (q.length < 4) return [];
  const data = await cached(`addr:${q.toLowerCase()}`, 30 * 60_000, () =>
    getJson<Geo>(`https://data.geopf.fr/geocodage/search?q=${encodeURIComponent(q)}&autocomplete=1&limit=5&index=address`, 2500),
  );
  return (data?.features ?? []).map((f) => ({ label: f.properties.label, postcode: f.properties.postcode ?? "", city: f.properties.city ?? "" }));
}
