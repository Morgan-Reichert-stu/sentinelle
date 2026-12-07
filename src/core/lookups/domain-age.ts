import "server-only";
import { env } from "@/lib/env";
import { cached, getJson } from "./cache";

/**
 * ÂGE D'UN DOMAINE — RDAP (registre public des noms de domaine) :
 * rdap.nic.fr (AFNIC) pour les .fr, rdap.org pour les autres extensions.
 * Un domaine sosie créé il y a quelques jours est un des meilleurs indices de fraude.
 */
export type DomainAge = { days: number; createdOn: string } | null;
type Rdap = { events?: { eventAction: string; eventDate: string }[] };

export async function domainAge(raw: string): Promise<DomainAge> {
  const domain = raw.trim().toLowerCase().replace(/^www\./, "");
  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(domain)) return null;
  if (!env.ENABLE_RDAP) return null;
  return cached(`rdap:${domain}`, 12 * 3600_000, async () => {
    const url = domain.endsWith(".fr") ? `https://rdap.nic.fr/domain/${domain}` : `https://rdap.org/domain/${domain}`;
    const data = await getJson<Rdap>(url, 3000);
    const reg = data?.events?.find((e) => e.eventAction === "registration")?.eventDate;
    if (!reg) return null;
    return { days: Math.floor((Date.now() - new Date(reg).getTime()) / 86_400_000), createdOn: reg.slice(0, 10) };
  });
}

export function ageLabel(days: number): string {
  if (days < 1) return "aujourd'hui";
  if (days < 60) return `il y a ${days} jour${days > 1 ? "s" : ""}`;
  if (days < 730) return `il y a ${Math.round(days / 30)} mois`;
  return `il y a ${Math.floor(days / 365)} ans`;
}
