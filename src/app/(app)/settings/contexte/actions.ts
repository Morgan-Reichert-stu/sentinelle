"use server";

import { revalidatePath } from "next/cache";
import { audit } from "@/core/audit/log";
import { requirePermission } from "@/core/auth/session";
import { refreshClientContext } from "@/core/context/build";

/** Reconstruire maintenant le contexte de l'entreprise (sinon : chaque jour, et avant une analyse s'il a plus d'un jour). */
export async function refreshContextNow() {
  const session = await requirePermission("settings.manage");
  const r = await refreshClientContext(session.organization.id);
  await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: "context.refreshed", metadata: { chunks: r.chunks } });
  revalidatePath("/settings/contexte");
}
