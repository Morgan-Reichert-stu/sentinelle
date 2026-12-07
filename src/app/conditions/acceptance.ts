import "server-only";
import { env } from "@/lib/env";
import { legalDb } from "./db";
import { TERMS_VERSION } from "./version";

/**
 * PREUVE DES ACCEPTATIONS (table consent_records, migration 0026).
 * - recordConsent : écrit la preuve (qui, quoi, quelle version, quand), deux essais.
 *   Renvoie false si la preuve n'a pas pu être écrite : l'appelant ne doit alors rien
 *   supposer (pas de lien partenaire activé, compte « à régulariser »).
 * - needsTermsAcceptance : vrai si la dernière acceptation des conditions ne porte pas
 *   sur la version en vigueur (nouvelle version, ou preuve manquante à l'inscription).
 *   À appeler depuis le layout de la console pour renvoyer vers /conditions/accepter :
 *     if (await needsTermsAcceptance(session.userId, session.email)) redirect("/conditions/accepter");
 *   En DEMO_MODE, les comptes fictifs en .test (créés par le seed, sans preuve) ne sont pas bloqués.
 * - recordConsent({ …, granted: false }) : preuve du RETRAIT d'un accord (art. 7(3)), par exemple
 *   quand l'entreprise retire l'accès d'un partenaire dans Mon entreprise.
 */
export type ConsentSubject = "terms" | "partner_access";

export async function recordConsent(input: {
  userId: string;
  organizationId: string | null;
  subject: ConsentSubject;
  version: string;
  partnerPortfolioId?: string | null;
  /** false = retrait de l'accord (par défaut : accord donné). */
  granted?: boolean;
}): Promise<boolean> {
  const row = {
    user_id: input.userId,
    organization_id: input.organizationId,
    subject: input.subject,
    document_version: input.version,
    granted: input.granted ?? true,
    partner_portfolio_id: input.partnerPortfolioId ?? null,
  };
  for (let attempt = 1; attempt <= 2; attempt++) {
    const { error } = await legalDb().from("consent_records").insert(row);
    if (!error) return true;
    console.error(`[consentement] preuve non enregistrée (${input.subject}, essai ${attempt})`, error.message);
  }
  return false;
}

export async function needsTermsAcceptance(userId: string, email?: string | null): Promise<boolean> {
  if (env.DEMO_MODE && email?.toLowerCase().endsWith(".test")) return false;
  const { data, error } = await legalDb()
    .from("consent_records")
    .select("document_version")
    .eq("user_id", userId)
    .eq("subject", "terms")
    .eq("granted", true)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  // Base indisponible : on ne bloque pas la console (l'écran redemandera plus tard).
  if (error) return false;
  return (data as { document_version?: string } | null)?.document_version !== TERMS_VERSION;
}
