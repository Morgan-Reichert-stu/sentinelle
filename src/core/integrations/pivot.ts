import { z } from "zod";
import { SIREN_PATTERN } from "@/lib/siren";

/**
 * MODÈLE PIVOT des intégrations : tout ce qui arrive d'un outil tiers (CRM,
 * ERP, compta, messagerie, banque, API) est traduit dans ces formes communes
 * AVANT d'entrer dans Sentinelle. Le moteur ne connaît jamais l'outil d'origine.
 */
export const counterpartyRef = z.object({
  externalId: z.string().min(1).max(200).optional(),
  name: z.string().trim().min(1).max(200),
  siren: z.string().regex(SIREN_PATTERN).optional(),
  vat: z.string().max(20).optional(),
  domain: z.string().max(120).optional(),
  country: z.string().regex(/^[A-Z]{2}$/).optional(),
  kind: z.enum(["supplier", "customer", "partner", "other"]).optional(),
});
export type CounterpartyRef = z.infer<typeof counterpartyRef>;

export const pivotRecord = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("bank_account"),
    externalId: z.string().max(200).optional(),
    counterparty: counterpartyRef,
    iban: z.string().min(15).max(40),
    bic: z.string().max(11).optional(),
    bankName: z.string().max(80).optional(),
    holder: z.string().max(200).optional(),
  }),
  z.object({
    kind: z.literal("email"),
    externalId: z.string().max(200).optional(),
    fromName: z.string().max(200).optional(),
    fromAddress: z.email(),
    replyTo: z.email().optional(),
    to: z.array(z.email()).max(20).optional(),
    subject: z.string().max(500),
    body: z.string().max(50_000),
    receivedAt: z.iso.datetime({ offset: true }).optional(),
    headers: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).optional(),
  }),
  z.object({
    kind: z.literal("employee"),
    externalId: z.string().max(200).optional(),
    fullName: z.string().trim().min(2).max(120),
    email: z.email(),
    jobTitle: z.string().max(120).optional(),
    managerEmail: z.email().optional(),
    phone: z.string().max(30).optional(),
    status: z.enum(["active", "left"]).default("active"),
  }),
  z.object({
    kind: z.literal("absence"),
    externalId: z.string().max(200).optional(),
    employeeEmail: z.email(),
    type: z.enum(["absence", "travel"]),
    title: z.string().max(200),
    startsAt: z.iso.datetime({ offset: true }),
    endsAt: z.iso.datetime({ offset: true }),
    location: z.string().max(120).optional(),
    country: z.string().regex(/^[A-Z]{2}$/).optional(),
  }),
  z.object({
    kind: z.literal("payment"),
    externalId: z.string().max(200).optional(),
    counterparty: counterpartyRef,
    iban: z.string().min(15).max(40),
    amount: z.number().positive().max(10_000_000),
    label: z.string().max(140).optional(),
  }),
  // Facture électronique reçue (copie des données transmises par la plateforme agréée)
  z.object({
    kind: z.literal("invoice"),
    externalId: z.string().max(200).optional(),
    counterparty: counterpartyRef,
    number: z.string().min(1).max(60),
    issueDate: z.iso.date(),
    dueDate: z.iso.date().optional(),
    totalHT: z.number().min(0).max(100_000_000),
    totalTVA: z.number().min(0).max(100_000_000),
    totalTTC: z.number().positive().max(100_000_000),
    currency: z.string().length(3).default("EUR"),
    iban: z.string().min(15).max(40).optional(),
    platform: z.string().max(80).optional(),
    format: z.enum(["factur-x", "ubl", "cii"]).optional(),
  }),
]);
export type PivotRecord = z.infer<typeof pivotRecord>;
