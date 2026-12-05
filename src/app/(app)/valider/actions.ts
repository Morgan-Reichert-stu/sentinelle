"use server";

import { z } from "zod";
import { getSession } from "@/core/auth/session";
import { isApprovalAction } from "@/core/auth/approval-actions";
import * as approvals from "@/core/auth/approvals";

/** Ordinateur : lance une demande de validation pour une action sensible. */
export async function requestApproval(action: string, value: string, device: string, agent: string) {
  if (!isApprovalAction(action)) return { error: "Action inconnue." } as const;
  const session = await getSession();
  return approvals.startApproval(session, action, String(value).slice(0, 200), String(device), String(agent));
}

/** Ordinateur : où en est la demande ? */
export async function getApprovalStatus(id: string) {
  const session = await getSession();
  return approvals.approvalStatus(session, z.uuid().parse(id));
}

/** Téléphone : demandes en attente (sans le code). */
export async function listPendingApprovals() {
  const session = await getSession();
  return approvals.pendingApprovals(session);
}

/** Téléphone : saisie du code, ou refus. */
export async function respondToApproval(id: string, code: string | null) {
  const session = await getSession();
  const approvalId = z.uuid().parse(id);
  return approvals.answerApproval(session, approvalId, code === null ? { deny: true } : { code: z.string().max(4).parse(code) });
}
