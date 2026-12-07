import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { eur } from "@/lib/format";
import { ibanCountry, normalizeIban } from "@/lib/iban";
import { partnerForCounterparty } from "./registry";
import { guestContactForCounterparty, type GuestContact } from "./guest-verification";

export type VerificationTarget =
  | { kind: "member"; orgId: string; orgName: string; level: number; counterpartyId: string; counterpartyName: string }
  /** `guest` : contact de confiance joignable sans compte (lien à usage unique). */
  | { kind: "not_member"; counterpartyId: string; counterpartyName: string; guest: GuestContact | null }
  | { kind: "unknown" };

/** Pour une alerte : quel partenaire peut confirmer ou démentir ? */
export async function verificationTargetForAlert(alertId: string): Promise<VerificationTarget> {
  const supabase = await createClient();
  const { data: alert } = await supabase.from("alerts").select("organization_id, entity_type, entity_id, investigation_id").eq("id", alertId).maybeSingle();
  if (!alert?.entity_id) return { kind: "unknown" };

  let counterpartyId: string | null = null;
  const { data: inv } = await supabase.from("investigations").select("counterparty_id").eq("id", alert.investigation_id).maybeSingle();
  counterpartyId = inv?.counterparty_id ?? null;
  if (!counterpartyId && alert.entity_type === "email") {
    const { data } = await supabase.from("emails").select("counterparty_id").eq("id", alert.entity_id).maybeSingle();
    counterpartyId = data?.counterparty_id ?? null;
  }
  if (!counterpartyId && alert.entity_type === "payment") {
    const { data } = await supabase.from("payments").select("counterparty_id").eq("id", alert.entity_id).maybeSingle();
    counterpartyId = data?.counterparty_id ?? null;
  }
  if (!counterpartyId && alert.entity_type === "bank_account") {
    const { data } = await supabase.from("bank_accounts").select("counterparty_id").eq("id", alert.entity_id).maybeSingle();
    counterpartyId = data?.counterparty_id ?? null;
  }
  if (!counterpartyId) return { kind: "unknown" };

  const { data: cp } = await supabase.from("counterparties").select("name").eq("id", counterpartyId).single();
  const partnerId = await partnerForCounterparty(alert.organization_id, counterpartyId);
  if (!partnerId) {
    return { kind: "not_member", counterpartyId, counterpartyName: cp?.name ?? "ce tiers", guest: await guestContactForCounterparty(counterpartyId) };
  }
  const { data: org } = await createAdminClient().from("organizations").select("name, certification_level").eq("id", partnerId).single();
  return { kind: "member", orgId: partnerId, orgName: org?.name ?? "", level: org?.certification_level ?? 0, counterpartyId, counterpartyName: cp?.name ?? "" };
}

const IBAN_RE = /\b([A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){2,7}(?: ?[A-Z0-9]{1,4})?)\b/;

/**
 * Construit la question et le contexte MINIMAL envoyés au partenaire :
 * jamais le contenu complet du mail, IBAN réduit au pays (les 4 derniers
 * caractères servent de preuve et ne sont pas affichés au partenaire).
 */
/**
 * L'IBAN et ses 4 derniers caractères ne vont JAMAIS dans `context` (lisible par l'entreprise interrogée via l'API) :
 * ils sont rangés dans verification_secrets (serveur seulement). Sinon, le contrôle des « 4 derniers caractères »
 * se contournerait en lisant la demande. `iban_last4` garde une valeur masquée pour l'affichage du champ de saisie.
 */
const IBAN_CHECK = { iban_check: true, iban_last4: "••••" } as const;
export type VerificationSecret = { iban: string; iban_last4: string };

// Table ajoutée par la migration 0028 (types générés à régénérer : `supabase gen types`)
const secrets = () => (createAdminClient() as unknown as SupabaseClient).from("verification_secrets");

export async function saveVerificationSecret(requestId: string, secret: VerificationSecret | null | undefined) {
  if (!secret) return;
  const { error } = await secrets().upsert({ request_id: requestId, iban: secret.iban, iban_last4: secret.iban_last4 });
  if (error) throw new Error("Demande impossible pour le moment. Réessayez.");
}

export async function verificationSecret(requestId: string): Promise<VerificationSecret | null> {
  const { data } = await secrets().select("iban, iban_last4").eq("request_id", requestId).maybeSingle();
  return (data as VerificationSecret | null) ?? null;
}

/** Les 4 derniers caractères saisis correspondent-ils ? (vrai si la demande ne porte pas sur un IBAN) */
export async function ibanProofMatches(requestId: string, typed: string | null | undefined): Promise<boolean> {
  const [secret, { data: req }] = await Promise.all([
    verificationSecret(requestId),
    createAdminClient().from("verification_requests").select("context").eq("id", requestId).maybeSingle(),
  ]);
  const ctx = (req?.context ?? {}) as Record<string, unknown>;
  // Demande sur un IBAN dont le secret manque : on refuse (fail closed)
  if (!secret?.iban_last4) return !ctx.iban_check;
  return (typed ?? "").replace(/\s/g, "").toUpperCase() === secret.iban_last4.toUpperCase();
}

export async function buildVerificationPayload(alertId: string, requesterName: string) {
  const supabase = await createClient();
  const { data: alert } = await supabase.from("alerts").select("entity_type, entity_id").eq("id", alertId).single();
  if (!alert?.entity_id) return null;

  if (alert.entity_type === "email") {
    const { data: e } = await supabase.from("emails").select("from_address, subject, received_at, body_text").eq("id", alert.entity_id).single();
    if (!e) return null;
    const iban = e.body_text.match(IBAN_RE)?.[1]?.replace(/ /g, "");
    const amount = e.body_text.match(/(\d{1,3}(?:[\s .]\d{3})*(?:,\d{1,2})?)\s?€/)?.[1];
    return {
      subjectType: "email" as const,
      subjectId: alert.entity_id,
      question: iban
        ? `Avez-vous demandé à ${requesterName} de régler vos factures sur un nouveau compte bancaire ?`
        : `Avez-vous envoyé ce message à ${requesterName} ?`,
      context: {
        from: e.from_address,
        subject: e.subject,
        received_at: e.received_at,
        ...(amount ? { amount: `${amount} €` } : {}),
        ...(iban ? { iban_country: ibanCountry(iban), ...IBAN_CHECK } : {}),
      },
      secret: iban ? { iban: normalizeIban(iban), iban_last4: normalizeIban(iban).slice(-4) } : null,
    };
  }
  if (alert.entity_type === "payment") {
    const { data: p } = await supabase.from("payments").select("amount, iban, label, bank_accounts(bank_name)").eq("id", alert.entity_id).single();
    if (!p) return null;
    return {
      subjectType: "payment" as const,
      subjectId: alert.entity_id,
      question: `Ces coordonnées bancaires sont-elles bien les vôtres pour recevoir ${eur(p.amount)} de ${requesterName} ?`,
      context: {
        amount: eur(p.amount),
        label: p.label,
        bank: p.bank_accounts?.bank_name ?? null,
        iban_country: ibanCountry(p.iban),
        ...IBAN_CHECK,
      },
      secret: { iban: normalizeIban(p.iban), iban_last4: normalizeIban(p.iban).slice(-4) },
    };
  }
  if (alert.entity_type === "bank_account") {
    const { data: b } = await supabase.from("bank_accounts").select("iban, bank_name").eq("id", alert.entity_id).single();
    if (!b) return null;
    return {
      subjectType: "bank_account" as const,
      subjectId: alert.entity_id,
      question: `Avez-vous changé les coordonnées bancaires que ${requesterName} doit utiliser pour vous payer ?`,
      context: { bank: b.bank_name, iban_country: ibanCountry(b.iban), ...IBAN_CHECK },
      secret: { iban: normalizeIban(b.iban), iban_last4: normalizeIban(b.iban).slice(-4) },
    };
  }
  return null;
}
