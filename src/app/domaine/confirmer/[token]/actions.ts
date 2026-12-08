"use server";

import { z } from "zod";
import { confirmMailboxProof } from "@/core/network/domain-proof";
import { limitByIp, TOO_MANY } from "@/core/security/rate-limit";

export type ConfirmState = { ok?: string; error?: string } | undefined;

export async function confirmDomain(_: ConfirmState, form: FormData): Promise<ConfirmState> {
  const token = z.string().regex(/^[A-Za-z0-9_-]{16,128}$/).safeParse(form.get("token"));
  if (!token.success) return { error: "Lien invalide." };
  if (await limitByIp("signupIp")) return { error: TOO_MANY };
  const r = await confirmMailboxProof(token.data);
  return r.ok ? { ok: `C'est fait : ${r.domain} est désormais le domaine certifié de ${r.orgName}. Vous pouvez fermer cette page.` } : { error: r.error };
}
