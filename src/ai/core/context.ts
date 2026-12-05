import "server-only";
import { ALERT_THRESHOLD } from "@/ai/scoring";
import { createAdminClient } from "@/lib/supabase/admin";
import { channelHash } from "@/core/network/identity";
import { partnerForCounterparty, partnerProfile } from "@/core/network/registry";

/**
 * CŒUR DE L'IA — accès aux données.
 *
 * C'est la SEULE porte d'entrée des agents et outils vers les données.
 * Garanties :
 *  - LECTURE SEULE (aucune méthode d'écriture ici) ;
 *  - CLOISONNEMENT : chaque requête est filtrée sur l'organisation de l'enquête ;
 *  - SURFACE MINIMALE : on expose des questions métier, pas des tables brutes.
 */
export type AiContext = ReturnType<typeof createAiContext>;

export function createAiContext(organizationId: string) {
  const db = createAdminClient();
  const org = organizationId;

  return {
    organizationId: org,

    async organization() {
      const { data } = await db.from("organizations").select("*").eq("id", org).single();
      return data;
    },

    async email(id: string) {
      const { data } = await db.from("emails").select("*").eq("organization_id", org).eq("id", id).maybeSingle();
      return data;
    },

    async payment(id: string) {
      const { data } = await db.from("payments").select("*").eq("organization_id", org).eq("id", id).maybeSingle();
      return data;
    },

    async invoice(id: string) {
      const { data } = await db.from("invoices").select("*").eq("id", id).eq("organization_id", org).maybeSingle();
      return data;
    },

    async bankAccount(id: string) {
      const { data } = await db.from("bank_accounts").select("*").eq("organization_id", org).eq("id", id).maybeSingle();
      return data;
    },

    async counterparty(id: string) {
      const { data } = await db.from("counterparties").select("*").eq("organization_id", org).eq("id", id).maybeSingle();
      return data;
    },

    async counterparties() {
      const { data } = await db.from("counterparties").select("*").eq("organization_id", org);
      return data ?? [];
    },

    async contactsOf(counterpartyId: string) {
      const { data } = await db
        .from("contacts")
        .select("*")
        .eq("organization_id", org)
        .eq("counterparty_id", counterpartyId);
      return data ?? [];
    },

    async contactByEmail(email: string) {
      const { data } = await db
        .from("contacts")
        .select("*")
        .eq("organization_id", org)
        .ilike("email", email)
        .limit(1)
        .maybeSingle();
      return data;
    },

    /** Tous les IBAN connus d'un tiers, du plus récent au plus ancien. */
    async bankAccountsOf(counterpartyId: string) {
      const { data } = await db
        .from("bank_accounts")
        .select("*")
        .eq("organization_id", org)
        .eq("counterparty_id", counterpartyId)
        .order("created_at", { ascending: false });
      return data ?? [];
    },

    /** Un IBAN est-il déjà utilisé par UN AUTRE tiers ? (signal fort de fraude) */
    async counterpartiesUsingIban(iban: string) {
      const { data } = await db
        .from("bank_accounts")
        .select("counterparty_id")
        .eq("organization_id", org)
        .eq("iban", iban);
      return [...new Set((data ?? []).map((r) => r.counterparty_id))];
    },

    /** Historique des montants payés à un tiers (paiements + relevé bancaire). */
    async paymentHistory(counterpartyId: string, excludePaymentId?: string) {
      const [payments, transactions] = await Promise.all([
        db
          .from("payments")
          .select("id, amount, created_at, status")
          .eq("organization_id", org)
          .eq("counterparty_id", counterpartyId)
          .in("status", ["approved", "sent"]),
        db
          .from("bank_transactions")
          .select("amount, booking_date")
          .eq("organization_id", org)
          .eq("counterparty_id", counterpartyId)
          .lt("amount", 0),
      ]);
      const fromPayments = (payments.data ?? [])
        .filter((p) => p.id !== excludePaymentId)
        .map((p) => ({ amount: Number(p.amount), date: new Date(p.created_at) }));
      const fromBank = (transactions.data ?? []).map((t) => ({
        amount: Math.abs(Number(t.amount)),
        date: new Date(t.booking_date),
      }));
      return [...fromPayments, ...fromBank];
    },

    async members() {
      const { data } = await db.from("organization_members").select("*").eq("organization_id", org).eq("is_active", true);
      return data ?? [];
    },

    async member(id: string) {
      const { data } = await db.from("organization_members").select("*").eq("organization_id", org).eq("id", id).maybeSingle();
      return data;
    },

    /** Événements de calendrier d'un membre qui couvrent un instant donné. */
    async calendarAt(memberId: string, at: Date) {
      const iso = at.toISOString();
      const { data } = await db
        .from("calendar_events")
        .select("*")
        .eq("organization_id", org)
        .eq("member_id", memberId)
        .lte("starts_at", iso)
        .gte("ends_at", iso);
      return data ?? [];
    },

    /** Niveau de vigilance de l'entreprise : score à partir duquel on alerte. */
    async alertThreshold() {
      const { data } = await db.from("organizations").select("alert_threshold").eq("id", org).single();
      return data?.alert_threshold ?? ALERT_THRESHOLD;
    },

    /** Règles personnalisées de l'entreprise (les défauts sont dans le code). */
    async ruleOverrides() {
      const { data } = await db.from("rules").select("*").eq("organization_id", org);
      return data ?? [];
    },

    /** Page certifiée du partenaire relié à ce tiers (Réseau Sentinelle), ou null. */
    async networkPartner(counterpartyId: string) {
      const id = await partnerForCounterparty(org, counterpartyId);
      return id ? partnerProfile(id) : null;
    },

    /** Ce canal (domaine / IBAN) est-il certifié par ce partenaire ? */
    async partnerCertifies(partnerOrgId: string, kind: "domain" | "iban", value: string) {
      const { data } = await db
        .from("org_channels")
        .select("id")
        .eq("organization_id", partnerOrgId)
        .eq("kind", kind)
        .eq("value_hash", channelHash(kind, value))
        .eq("status", "verified")
        .maybeSingle();
      return !!data;
    },

    /** Réputation partagée : on ne récupère qu'un statut agrégé, jamais qui a signalé. */
    async reputation(kind: "email" | "domain" | "phone" | "iban", value: string) {
      const { data } = await db.rpc("lookup_identifier", { kind, raw: value });
      return data?.[0] ?? null;
    },
  };
}
