import type { Connector } from "../connector";

/**
 * CONNECTEUR DE DÉMONSTRATION — un CRM fictif qui envoie ses changements par
 * webhook, dans SON propre format. Il montre la seule chose qu'un connecteur
 * doit faire : traduire vers le modèle pivot.
 */
type DemoCrmEvent =
  | {
      event: "company.payment_details_updated";
      company: { id: string; legal_name: string; siren?: string; email_domain?: string; country_code?: string };
      payment_details: { iban: string; bic?: string; bank?: string; account_holder?: string };
    }
  | { event: string; [k: string]: unknown };

export const demoCrm: Connector<DemoCrmEvent> = {
  id: "demo-crm",
  name: "CRM de démonstration",
  auth: "api_key",
  capabilities: ["counterparties", "bank_accounts"],
  toPivot(raw) {
    if (raw.event !== "company.payment_details_updated") return null;
    const e = raw as Extract<DemoCrmEvent, { event: "company.payment_details_updated" }>;
    return {
      kind: "bank_account",
      externalId: `${e.company.id}:${e.payment_details.iban}`,
      counterparty: {
        externalId: e.company.id,
        name: e.company.legal_name,
        siren: e.company.siren,
        domain: e.company.email_domain,
        country: e.company.country_code,
        kind: "supplier",
      },
      iban: e.payment_details.iban,
      bic: e.payment_details.bic,
      bankName: e.payment_details.bank,
      holder: e.payment_details.account_holder,
    };
  },
};
