"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { audit } from "@/core/audit/log";
import { consumeApproval } from "@/core/auth/approvals";
import { publishEvent } from "@/core/events/bus";
import { approvePayment } from "@/core/payments/approval";
import { logCallback } from "@/core/payments/callbacks";
import { isValidIban, normalizeIban } from "@/lib/iban";
import { requirePermission } from "@/core/auth/session";
import { decideProposal, isHold, permissionFor } from "@/core/pool/proposals";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

type State = { error?: string; ok?: string } | undefined;
const schema = z.object({ proposal_id: z.uuid() });

/** L'action de la proposition, lue dans l'entreprise de la session (jamais une autre). */
async function actionOf(proposalId: string) {
  const session = await requirePermission("alerts.resolve");
  const { data } = await createAdminClient().from("agent_proposals").select("action").eq("organization_id", session.organization.id).eq("id", proposalId).maybeSingle();
  return data?.action ?? null;
}

/** Retenir une proposition d'agent (confirmer un blocage, prendre en charge un contre-appel…). */
export async function approveProposal(_: State, form: FormData): Promise<State> {
  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "Proposition invalide." };
  const action = await actionOf(parsed.data.proposal_id);
  if (!action) return { error: "Proposition introuvable." };
  const session = await requirePermission(permissionFor(action));
  const result = await decideProposal(session, parsed.data.proposal_id, "approve");
  revalidatePath("/", "layout");
  return result;
}

/** Écarter une proposition. Lever un blocage est sensible : validation sur le téléphone obligatoire. */
export async function refuseProposal(_: State, form: FormData): Promise<State> {
  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "Proposition invalide." };
  const action = await actionOf(parsed.data.proposal_id);
  if (!action) return { error: "Proposition introuvable." };
  const session = await requirePermission(permissionFor(action));
  if (isHold(action)) {
    const refused = await consumeApproval(session, "proposal.release", form.get("approval_id"), parsed.data.proposal_id);
    if (refused) return { error: refused };
  }
  const result = await decideProposal(session, parsed.data.proposal_id, "refuse");
  revalidatePath("/", "layout");
  return result;
}

// =============================================================================
// Contre-appel, changement de RIB reçu hors mail, validation d'un virement
// =============================================================================

const callbackSchema = z.object({
  alertId: z.uuid(),
  proposalId: z.uuid().optional(),
  personCalled: z.string().trim().min(2, "Indiquez qui vous avez appelé.").max(120),
  numberSource: z.enum(["on_file", "other"]),
  numberLast4: z.union([z.literal(""), z.string().regex(/^\d{4}$/, "4 chiffres attendus.")]).optional(),
  outcome: z.enum(["confirmed", "denied", "no_answer"]),
  note: z.string().max(500).optional(),
});

/** Consigner un contre-appel : qui, sur quel numéro, quel résultat. */
export async function recordCallback(_: State, form: FormData): Promise<State> {
  const session = await requirePermission("alerts.resolve");
  const parsed = callbackSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const result = await logCallback(session, parsed.data);
  revalidatePath("/", "layout");
  return result;
}

const noticeSchema = z.object({
  counterpartyId: z.uuid({ error: "Choisissez le partenaire concerné." }),
  iban: z.string().min(10, "Saisissez l'IBAN reçu."),
  channel: z.enum(["phone", "post", "whatsapp", "in_person", "other"]),
  note: z.string().max(500).optional(),
});
const CHANNELS = { phone: "téléphone", post: "courrier", whatsapp: "messagerie instantanée", in_person: "en personne", other: "autre canal" } as const;

/**
 * Changement de RIB reçu par téléphone, courrier ou messagerie : même analyse qu'un changement
 * reçu par mail. L'IBAN est enregistré inactif et non vérifié ; rien n'est payé dessus sans contrôle.
 */
export async function declareBankChange(_: State, form: FormData): Promise<State> {
  const session = await requirePermission("finance.write");
  const parsed = noticeSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  const iban = normalizeIban(d.iban);
  if (!isValidIban(iban)) return { error: "IBAN invalide (clé de contrôle incorrecte)." };
  const db = createAdminClient();
  const org = session.organization.id;
  const { data: cp } = await db.from("counterparties").select("id, name").eq("organization_id", org).eq("id", d.counterpartyId).maybeSingle();
  if (!cp) return { error: "Partenaire introuvable." };
  const { data: known } = await db.from("bank_accounts").select("id, iban, is_active").eq("organization_id", org).eq("counterparty_id", cp.id);
  if ((known ?? []).some((a) => a.iban === iban)) return { error: "Cet IBAN est déjà dans la fiche de ce partenaire." };
  const previous = (known ?? []).find((a) => a.is_active)?.iban ?? null;

  const { data: account, error } = await db
    .from("bank_accounts")
    .insert({ organization_id: org, counterparty_id: cp.id, iban, verification: "unverified", source: "manual", is_active: false })
    .select("id")
    .single();
  if (error || !account) return { error: "Enregistrement impossible." };
  await audit({ organizationId: org, actorUserId: session.userId, action: "bank_change.declared", entityType: "bank_account", entityId: account.id, metadata: { channel: d.channel, counterparty_id: cp.id, note: d.note?.slice(0, 500) ?? null } });
  await publishEvent({ type: "bank_account.added", organizationId: org, sourceModule: "finance", entityType: "bank_account", entityId: account.id, payload: { counterpartyId: cp.id, bankAccountId: account.id, previousIban: previous } });
  revalidatePath("/", "layout");
  return { ok: `Changement reçu par ${CHANNELS[d.channel]} enregistré pour ${cp.name}. L'IBAN reste inactif : l'analyse est en cours, le résultat arrive dans « À traiter ».` };
}

/** Valider un virement en tant que deuxième personne (refusé tant qu'un garde-fou tient). */
export async function approveTransfer(_: State, form: FormData): Promise<State> {
  const session = await requirePermission("payment.approve");
  const id = z.uuid().safeParse(form.get("paymentId"));
  if (!id.success) return { error: "Virement invalide." };
  const result = await approvePayment(session, id.data);
  revalidatePath("/", "layout");
  return result;
}


/** Alerte réseau (« alerte de quartier ») : marquer comme lue. RLS : membres de l'entreprise destinataire. */
export async function dismissBroadcast(form: FormData) {
  const session = await requirePermission("network.request");
  const id = z.uuid().parse(form.get("id"));
  const supabase = await createClient();
  await supabase
    .from("network_broadcasts")
    .update({ status: "dismissed", dismissed_by: session.userId, dismissed_at: new Date().toISOString() })
    .eq("id", id)
    .eq("organization_id", session.organization.id);
  await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: "network.collective_alert_read", entityType: "network_broadcast", entityId: id });
  revalidatePath("/", "layout");
  redirect("/a-traiter");
}
