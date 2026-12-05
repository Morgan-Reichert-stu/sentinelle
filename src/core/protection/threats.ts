import { isValidIban, normalizeIban } from "@/lib/iban";

/** Devine le type d'identifiant saisi dans la base de menaces. */
export type ThreatKind = "email" | "domain" | "phone" | "iban" | "url";

export function detectKind(raw: string): { kind: ThreatKind; value: string } | null {
  const v = raw.trim();
  if (!v || v.length > 300) return null;
  if (/^https?:\/\//i.test(v)) return { kind: "url", value: v };
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return { kind: "email", value: v.toLowerCase() };
  const compact = v.replace(/\s/g, "").toUpperCase();
  if (/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(compact) && isValidIban(compact)) return { kind: "iban", value: normalizeIban(compact) };
  if (/^\+?[\d\s.()-]{9,}$/.test(v)) return { kind: "phone", value: v };
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(v)) return { kind: "domain", value: v.toLowerCase().replace(/^www\./, "") };
  return null;
}

export const KIND_LABEL: Record<ThreatKind, string> = { email: "Adresse mail", domain: "Domaine", phone: "Téléphone", iban: "IBAN", url: "Lien" };

export const CATEGORY_LABEL: Record<string, string> = {
  fake_rib: "Faux changement de RIB",
  ceo_fraud: "Fraude au président",
  phishing: "Hameçonnage",
  fake_advisor: "Faux conseiller bancaire",
  investment_scam: "Arnaque à l'investissement",
  other: "Autre fraude",
};
