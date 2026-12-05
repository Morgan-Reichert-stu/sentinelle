import type { Connector } from "../connector";

/**
 * CONNECTEUR « PLATEFORME AGRÉÉE » DE DÉMONSTRATION — une plateforme de
 * facturation électronique fictive transmet à Sentinelle une COPIE des données
 * de chaque facture reçue (champs de la norme européenne EN 16931).
 * Sentinelle ne transporte pas la facture : il vérifie qu'on paiera la bonne personne.
 */
type DemoPaEvent = {
  event: "invoice.received";
  platform?: string;
  format?: "factur-x" | "ubl" | "cii";
  invoice: {
    id: string;
    number: string; // BT-1
    issue_date: string; // BT-2
    due_date?: string; // BT-9
    currency?: string; // BT-5
    totals: { net: number; vat: number; gross: number }; // BT-109, BT-110, BT-112
  };
  seller: { name: string; siren?: string; vat_id?: string; country?: string }; // BG-4
  payment?: { iban?: string; bic?: string }; // BG-16 / BT-84
};

export const demoPa: Connector<DemoPaEvent> = {
  id: "demo-pa",
  name: "Plateforme de facturation électronique (démo)",
  auth: "api_key",
  capabilities: ["invoices", "bank_accounts"],
  toPivot(raw) {
    if (raw.event !== "invoice.received") return null;
    return {
      kind: "invoice",
      externalId: raw.invoice.id,
      counterparty: { name: raw.seller.name, siren: raw.seller.siren, vat: raw.seller.vat_id, country: raw.seller.country, kind: "supplier" },
      number: raw.invoice.number,
      issueDate: raw.invoice.issue_date,
      dueDate: raw.invoice.due_date,
      totalHT: raw.invoice.totals.net,
      totalTVA: raw.invoice.totals.vat,
      totalTTC: raw.invoice.totals.gross,
      currency: raw.invoice.currency ?? "EUR",
      iban: raw.payment?.iban,
      platform: raw.platform ?? "Plateforme agréée (démo)",
      format: raw.format,
    };
  },
};
