/**
 * AIDES DE SAISIE (navigateur et serveur, sans appel réseau) :
 * mise en forme, détection des fautes de frappe et explication en français.
 *  - IBAN : clé de contrôle, pays, correction d'une inversion de deux caractères ;
 *  - téléphone : format français, type de ligne (plan de numérotation de l'ARCEP) ;
 *  - mail : fautes de frappe courantes sur le domaine.
 */
import { formatIban, isValidIban, normalizeIban } from "./iban";

const COUNTRIES: Record<string, string> = {
  FR: "France",
  DE: "Allemagne",
  BE: "Belgique",
  ES: "Espagne",
  IT: "Italie",
  LU: "Luxembourg",
  NL: "Pays-Bas",
  PT: "Portugal",
  IE: "Irlande",
  AT: "Autriche",
  CH: "Suisse",
  GB: "Royaume-Uni",
  MC: "Monaco",
  LT: "Lituanie",
  LV: "Lettonie",
  EE: "Estonie",
  PL: "Pologne",
  CZ: "Tchéquie",
  SK: "Slovaquie",
  HU: "Hongrie",
  RO: "Roumanie",
  BG: "Bulgarie",
  GR: "Grèce",
  CY: "Chypre",
  MT: "Malte",
  HR: "Croatie",
  SI: "Slovénie",
  DK: "Danemark",
  SE: "Suède",
  FI: "Finlande",
  NO: "Norvège",
};
// Longueur officielle des IBAN (registre SWIFT) pour les pays les plus courants
const IBAN_LENGTH: Record<string, number> = {
  FR: 27,
  MC: 27,
  DE: 22,
  BE: 16,
  ES: 24,
  IT: 27,
  LU: 20,
  NL: 18,
  PT: 25,
  IE: 22,
  AT: 20,
  CH: 21,
  GB: 22,
  LT: 20,
  LV: 21,
  EE: 20,
  PL: 28,
};

export type IbanHint = {
  formatted: string;
  valid: boolean;
  country: string | null;
  foreign: boolean;
  message: string;
  tone: "ok" | "warn" | "bad" | "neutral";
  suggestion: string | null;
};

export function ibanHint(raw: string): IbanHint | null {
  const iban = normalizeIban(raw).replace(/[^A-Z0-9]/g, "");
  if (iban.length < 4) return null;
  const cc = iban.slice(0, 2);
  const country = COUNTRIES[cc] ?? null;
  const expected = IBAN_LENGTH[cc];
  const formatted = formatIban(iban);
  const base = { formatted, country, foreign: cc !== "FR", suggestion: null as string | null };
  if (!/^[A-Z]{2}/.test(iban))
    return { ...base, valid: false, tone: "bad", message: "Un IBAN commence par deux lettres (le pays), ex. FR76…" };
  if (expected && iban.length < expected)
    return {
      ...base,
      valid: false,
      tone: "neutral",
      message: `${country} : ${expected - iban.length} caractère${expected - iban.length > 1 ? "s" : ""} manquant${expected - iban.length > 1 ? "s" : ""}.`,
    };
  if (expected && iban.length > expected)
    return {
      ...base,
      valid: false,
      tone: "bad",
      message: `Trop long : un IBAN ${country ? `de ${country}` : ""} fait ${expected} caractères.`,
    };
  if (isValidIban(iban)) {
    return cc === "FR"
      ? { ...base, valid: true, tone: "ok", message: "IBAN valide · compte en France." }
      : {
          ...base,
          valid: true,
          tone: "warn",
          message: `IBAN valide · compte à l'étranger (${country ?? cc}). Vérifiez que c'est normal pour ce partenaire.`,
        };
  }
  // Clé fausse : une inversion de deux caractères voisins explique-t-elle l'erreur ?
  const fixes = new Set<string>();
  for (let i = 4; i < iban.length - 1; i++) {
    if (iban[i] === iban[i + 1]) continue;
    const c = iban.slice(0, i) + iban[i + 1] + iban[i] + iban.slice(i + 2);
    if (isValidIban(c)) fixes.add(c);
  }
  const suggestion = fixes.size === 1 ? formatIban([...fixes][0]) : null;
  return {
    ...base,
    valid: false,
    tone: "bad",
    suggestion,
    message: suggestion
      ? "Clé de contrôle fausse : deux caractères semblent inversés."
      : "Clé de contrôle fausse : faute de frappe, ou document falsifié. Recopiez-le depuis le RIB d'origine.",
  };
}

export type PhoneHint = { formatted: string; type: string; tone: "ok" | "warn" | "bad" | "neutral"; message: string };

/** Numéros français (plan de numérotation de l'ARCEP) ; numéros étrangers signalés. */
export function phoneHint(raw: string): PhoneHint | null {
  const s = raw.trim();
  if (s.replace(/\D/g, "").length < 4) return null;
  let digits = s.replace(/[^\d+]/g, "");
  if (digits.startsWith("+33")) digits = "0" + digits.slice(3);
  else if (digits.startsWith("0033")) digits = "0" + digits.slice(4);
  else if (digits.startsWith("+") || digits.startsWith("00")) {
    const intl = digits.replace(/^00/, "+");
    return {
      formatted: intl,
      type: "Numéro étranger",
      tone: "warn",
      message: `Indicatif ${intl.slice(0, 3)} : numéro à l'étranger. Inhabituel pour un partenaire français.`,
    };
  }
  digits = digits.replace(/\D/g, "");
  if (digits.length > 0 && digits[0] !== "0") digits = "0" + digits;
  const formatted = digits.replace(/(\d{2})(?=\d)/g, "$1 ").trim();
  if (digits.length < 10)
    return {
      formatted,
      type: "",
      tone: "neutral",
      message: `${10 - digits.length} chiffre${10 - digits.length > 1 ? "s" : ""} manquant${10 - digits.length > 1 ? "s" : ""}.`,
    };
  if (digits.length > 10) return { formatted, type: "", tone: "bad", message: "Trop long : un numéro français a 10 chiffres." };
  const p2 = digits.slice(0, 2);
  const p3 = digits.slice(0, 3);
  const p4 = digits.slice(0, 4);
  if (p2 === "06" || p2 === "07") return { formatted, type: "Mobile", tone: "ok", message: "Mobile français." };
  if (/^0[1-5]$/.test(p2)) {
    const region = { "01": "Île-de-France", "02": "Nord-Ouest", "03": "Nord-Est", "04": "Sud-Est", "05": "Sud-Ouest" }[p2];
    return { formatted, type: "Fixe", tone: "ok", message: `Ligne fixe (${region}).` };
  }
  if (p2 === "09")
    return {
      formatted,
      type: "Box / internet",
      tone: "neutral",
      message: "Ligne par internet (box) : n'importe qui peut en obtenir une, rappelez plutôt un numéro déjà connu.",
    };
  if (/^080[0-5]$/.test(p4)) return { formatted, type: "Numéro gratuit", tone: "ok", message: "Numéro gratuit." };
  if (p3 === "081" || p3 === "082" || p3 === "089")
    return {
      formatted,
      type: "Numéro surtaxé",
      tone: "bad",
      message: "Numéro surtaxé : rappeler ce numéro rapporte de l'argent à son titulaire. Méfiance s'il vient d'un message inattendu.",
    };
  if (p2 === "08") return { formatted, type: "Numéro spécial", tone: "neutral", message: "Numéro spécial (08)." };
  return { formatted, type: "", tone: "bad", message: "Ce numéro ne correspond à aucun format français." };
}

const DOMAIN_TYPOS: Record<string, string> = {
  "gmial.com": "gmail.com",
  "gmai.com": "gmail.com",
  "gamil.com": "gmail.com",
  "gmail.fr": "gmail.com",
  "gmil.com": "gmail.com",
  "hotmial.com": "hotmail.com",
  "hotmal.fr": "hotmail.fr",
  "outlok.com": "outlook.com",
  "outlook.fe": "outlook.fr",
  "yahooo.fr": "yahoo.fr",
  "orage.fr": "orange.fr",
};
const TLD_TYPOS: Record<string, string> = { rf: "fr", frr: "fr", ff: "fr", con: "com", cmo: "com", ocm: "com", comm: "com", vom: "com" };

/** « Vouliez-vous dire … ? » pour une faute de frappe dans le domaine. */
export function emailSuggestion(raw: string): string | null {
  const m = raw
    .trim()
    .toLowerCase()
    .match(/^([^\s@]+)@([^\s@]+\.[a-z]+)$/);
  if (!m) return null;
  const [, local, domain] = m;
  if (DOMAIN_TYPOS[domain]) return `${local}@${DOMAIN_TYPOS[domain]}`;
  const tld = domain.split(".").pop()!;
  if (TLD_TYPOS[tld]) return `${local}@${domain.slice(0, -tld.length)}${TLD_TYPOS[tld]}`;
  return null;
}
