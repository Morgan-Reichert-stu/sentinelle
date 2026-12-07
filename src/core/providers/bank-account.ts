import "server-only";
import { env } from "@/lib/env";

/**
 * TITULAIRE D'UN IBAN — la preuve qu'un compte appartient bien à l'entreprise.
 *
 * Production : connexion bancaire DSP2 (« information sur les comptes ») via un agrégateur agréé
 * par l'ACPR, avec l'accord explicite du client : la banque renvoie le NOM DU TITULAIRE du compte,
 * comparé ici à la raison sociale du registre. À raccorder une fois le contrat signé. Autre voie
 * déjà en place : l'attestation de la banque partenaire (ouverture du compte pro).
 * Démo : la banque est simulée (titulaire = raison sociale), et l'écran le dit.
 */
export type HolderCheck =
  | { status: "match" | "close" | "mismatch"; holder: string; provider: string; simulated: boolean }
  | { status: "unavailable"; reason: string };

export async function verifyAccountHolder(input: { iban: string; legalName: string }): Promise<HolderCheck> {
  if (env.DEMO_MODE) {
    const holder = input.legalName.toUpperCase();
    return { status: compareHolder(holder, input.legalName), holder, provider: "simulated", simulated: true };
  }
  return { status: "unavailable", reason: "La connexion bancaire n'est pas encore disponible. Demandez l'attestation de votre banque partenaire, ou réessayez plus tard." };
}

/* ----------------------------------------------------------------------------
 * Comparaison du titulaire et de la raison sociale (même principe que la « vérification
 * du bénéficiaire » des banques) : accents, casse, ponctuation et formes juridiques ignorés.
 * -------------------------------------------------------------------------- */
const LEGAL_FORMS = new Set(["sas", "sasu", "sarl", "eurl", "sa", "sci", "snc", "selarl", "selas", "scop", "ei", "eirl", "sca", "gie", "association", "ste", "societe", "et", "cie", "compagnie", "la", "le", "les", "de", "des", "du", "l", "d"]);
const tokens = (s: string) =>
  new Set(
    s
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/&/g, " et ")
      .replace(/[^a-z0-9]+/g, " ")
      .split(" ")
      .filter((w) => w && !LEGAL_FORMS.has(w)),
  );

export function compareHolder(holder: string, legalName: string): "match" | "close" | "mismatch" {
  const a = tokens(holder);
  const b = tokens(legalName);
  if (!a.size || !b.size) return "mismatch";
  const inter = [...a].filter((w) => b.has(w)).length;
  const jaccard = inter / new Set([...a, ...b]).size;
  if (jaccard === 1 || (inter === Math.min(a.size, b.size) && jaccard >= 0.75)) return "match";
  return jaccard >= 0.5 ? "close" : "mismatch";
}
