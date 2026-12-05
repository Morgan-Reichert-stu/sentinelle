/**
 * CATALOGUE DES ÉVÉNEMENTS INTER-MODULES.
 * C'est le contrat entre les modules et l'IA : un module publie un événement,
 * l'orchestrateur décide quels agents l'analysent.
 *
 * Ajouter un événement = l'ajouter ici + (éventuellement) une route dans
 * src/ai/orchestrator/routes.ts.
 */
export type EventPayloads = {
  // Module Mail
  "mail.received": { emailId: string };
  // Module Contacts / Tiers
  "counterparty.created": { counterpartyId: string };
  "contact.updated": { contactId: string; changedFields: string[] };
  "bank_account.added": { counterpartyId: string; bankAccountId: string; previousIban?: string | null };
  // Module Finance
  "invoice.received": { invoiceId: string };
  "payment.created": { paymentId: string };
  "payment.approved": { paymentId: string };
  // Module Calendrier
  "calendar.updated": { calendarEventId: string };
  // Module Import
  "import.completed": { importId: string; counts: Record<string, number> };
};

export type EventType = keyof EventPayloads;

export type ModuleId = "mail" | "contacts" | "finance" | "calendar" | "team" | "import" | "api";

export type DomainEvent<T extends EventType = EventType> = {
  type: T;
  organizationId: string;
  sourceModule: ModuleId;
  entityType?: string;
  entityId?: string;
  actorMemberId?: string | null;
  payload: EventPayloads[T];
};
