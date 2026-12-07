"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requirePermission } from "@/core/auth/session";
import { publishEvent } from "@/core/events/bus";
import { audit } from "@/core/audit/log";
import { createClient } from "@/lib/supabase/server";
import { fail, type ActionResult } from "@/lib/action-state";

const schema = z.object({
  bankAccountId: z.uuid(),
  amount: z.coerce.number().positive().max(10_000_000),
  label: z.string().trim().max(140).optional(),
});

/**
 * Prépare un virement (statut « à valider ») et le publie sur le bus :
 * Sentinelle l'analyse aussitôt, en arrière-plan. Rien n'est envoyé à la banque.
 */
export async function createTransfer(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const session = await requirePermission("finance.write");
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Vérifiez le bénéficiaire et le montant (positif, 10 millions d'euros au plus).");
  const input = parsed.data;
  const supabase = await createClient();

  const { data: account, error: readError } = await supabase
    .from("bank_accounts")
    .select("id, iban, counterparty_id")
    .eq("id", input.bankAccountId)
    .maybeSingle();
  if (readError) {
    console.error("[banque] lecture du compte :", readError.message);
    return fail("La base de données n'a pas répondu. Réessayez dans un instant.");
  }
  if (!account) return fail("Coordonnées bancaires introuvables. Choisissez un autre bénéficiaire.");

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
  if (error || !payment) {
    if (error) console.error("[banque] création du virement :", error.message);
    return fail("Virement impossible pour le moment. Réessayez dans un instant.");
  }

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
