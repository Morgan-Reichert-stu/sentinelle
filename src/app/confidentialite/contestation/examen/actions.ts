"use server";

import { z } from "zod";
import { hashToken } from "@/core/network/identity";
import { legalDb, limitedByIp } from "@/app/conditions/db";
import { mailRequester } from "../team";

/**
 * DÉCISION DE L'ÉQUIPE sur une contestation, depuis le lien d'examen reçu par mail.
 * Passe par review_dispute() (migration 0026) : mise en examen (suspend l'inscription),
 * retrait (supprime l'inscription) ou maintien motivé. Le demandeur reçoit un mail à chaque étape.
 */
export type ReviewState = { ok?: string; error?: string; field?: string } | undefined;

const schema = z.object({
  t: z.string().regex(/^[A-Za-z0-9_-]{16,64}$/),
  decision: z.enum(["in_review", "accepted", "rejected"], { error: "Choisissez une décision." }),
  note: z.string().trim().max(2000, "2 000 caractères au plus.").optional().default(""),
});

const DONE: Record<"in_review" | "accepted" | "rejected", string> = {
  in_review: "Demande mise en examen. L'inscription est suspendue. Le demandeur est prévenu.",
  accepted: "Inscription retirée. Le demandeur est prévenu.",
  rejected: "Inscription maintenue. Le motif a été envoyé au demandeur.",
};

export async function decideDispute(_: ReviewState, form: FormData): Promise<ReviewState> {
  if (await limitedByIp("disputeReviewIp", 30, 600)) return { error: "Trop de tentatives. Réessayez dans quelques minutes." };
  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { error: issue.path[0] === "t" ? "Lien invalide." : issue.message, field: String(issue.path[0] ?? "") };
  }
  const { t, decision, note } = parsed.data;
  if (decision !== "in_review" && note.length < 10) {
    return { error: "Motivez la décision en une phrase au moins (10 caractères). Ce texte est envoyé au demandeur.", field: "note" };
  }

  const db = legalDb();
  const { data: row, error: findError } = await db
    .from("reputation_disputes")
    .select("id, status, requester_email, created_at, email_verified_at")
    .eq("review_token_hash", hashToken(t))
    .maybeSingle();
  if (findError || !row) return { error: "Lien invalide ou demande introuvable." };
  const d = row as { id: string; status: string; requester_email: string; created_at: string; email_verified_at: string | null };
  if (d.status === "in_review" && decision === "in_review") return { error: "Cette demande est déjà en examen." };

  const { error } = await db.rpc("review_dispute", { dispute: d.id, new_status: decision, note: decision === "in_review" ? null : note });
  if (error) {
    console.error("[contestation] décision non enregistrée", error.message);
    return { error: "Décision non enregistrée : la demande a peut-être déjà été tranchée. Rechargez la page." };
  }
  const mailed = await mailRequester(d.requester_email, decision, { receivedAt: new Date(d.email_verified_at ?? d.created_at), note });
  if (mailed) await db.from("reputation_disputes").update({ requester_notified_at: new Date().toISOString() }).eq("id", d.id);
  return { ok: mailed ? DONE[decision] : `${DONE[decision].split(".")[0]}. Attention : le mail au demandeur n'est pas parti, écrivez-lui directement.` };
}
