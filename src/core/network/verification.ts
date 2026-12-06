import "server-only";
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
        ...(iban ? { iban_country: ibanCountry(iban), iban_last4: normalizeIban(iban).slice(-4), iban } : {}),
      },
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
        iban_last4: normalizeIban(p.iban).slice(-4),
      },
    };
  }
  if (alert.entity_type === "bank_account") {
    const { data: b } = await supabase.from("bank_accounts").select("iban, bank_name").eq("id", alert.entity_id).single();
    if (!b) return null;
    return {
      subjectType: "bank_account" as const,
      subjectId: alert.entity_id,
      question: `Avez-vous changé les coordonnées bancaires que ${requesterName} doit utiliser pour vous payer ?`,
      context: { bank: b.bank_name, iban_country: ibanCountry(b.iban), iban_last4: normalizeIban(b.iban).slice(-4), iban: b.iban },
    };
  }
  return null;
}
