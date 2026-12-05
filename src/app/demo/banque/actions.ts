"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requirePermission } from "@/core/auth/session";
import { publishEvent } from "@/core/events/bus";
import { audit } from "@/core/audit/log";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  bankAccountId: z.uuid(),
  amount: z.coerce.number().positive().max(10_000_000),
  label: z.string().trim().max(140).optional(),
});

/**
 * Prépare un virement (statut « à valider ») et le publie sur le bus :
 * Sentinelle l'analyse aussitôt, en arrière-plan. Rien n'est envoyé à la banque.
 */
export async function createTransfer(formData: FormData) {
  const session = await requirePermission("finance.write");
  const input = schema.parse(Object.fromEntries(formData));
  const supabase = await createClient();

  const { data: account } = await supabase
    .from("bank_accounts")
    .select("id, iban, counterparty_id")
    .eq("id", input.bankAccountId)
    .single();
  if (!account) throw new Error("Coordonnées bancaires introuvables");

  const { data: payment, error } = await supabase
    .from("payments")
    .insert({
      organization_id: session.organization.id,
      counterparty_id: account.counterparty_id,
      bank_account_id: account.id,
      iban: account.iban,
      amount: input.amount,
      label: input.label || null,
      status: "pending_approval",
      requested_by: session.member.id,
    })
    .select("id")
    .single();
  if (error || !payment) throw new Error(`Virement impossible : ${error?.message}`);

  await audit({
    organizationId: session.organization.id,
    actorUserId: session.userId,
    action: "payment.created",
    entityType: "payment",
    entityId: payment.id,
    metadata: { amount: input.amount },
  });
  await publishEvent({
    type: "payment.created",
    organizationId: session.organization.id,
    sourceModule: "finance",
    entityType: "payment",
    entityId: payment.id,
    actorMemberId: session.member.id,
    payload: { paymentId: payment.id },
  });

  redirect(`/demo/banque?tab=payments&id=${payment.id}`);
}
