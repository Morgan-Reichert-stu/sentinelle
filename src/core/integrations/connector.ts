import type { PivotRecord } from "./pivot";

/**
 * CONTRAT D'UN CONNECTEUR. Ajouter un outil (HubSpot, Pennylane, Gmail…) =
 * implémenter ce contrat. Le moteur, l'IA et l'interface ne changent pas.
 */
export type Capability = "counterparties" | "contacts" | "bank_accounts" | "invoices" | "payments" | "emails" | "calendar";

export type Connector<Raw = unknown> = {
  id: string;
  name: string;
  auth: "oauth2" | "api_key" | "none";
  capabilities: Capability[];
  /** Synchronisation initiale (historique), par lots. */
  initialSync?: (ctx: { organizationId: string }) => AsyncIterable<Raw[]>;
  /** Interrogation régulière quand l'outil n'envoie pas d'événements. */
  poll?: (since: Date, ctx: { organizationId: string }) => Promise<Raw[]>;
  /** Traduction d'un objet de l'outil vers le modèle pivot (null = ignoré). */
  toPivot: (raw: Raw) => PivotRecord | null;
};
