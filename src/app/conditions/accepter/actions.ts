"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { recordConsent } from "../acceptance";
import { TERMS_VERSION } from "../version";

export type AcceptState = { error?: string } | undefined;

/** Acceptation de la version en vigueur des conditions, par la personne connectée. Preuve écrite, sinon erreur. */
export async function acceptTerms(_: AcceptState, formData: FormData): Promise<AcceptState> {
  if (formData.get("accept") !== "on") return { error: "Cochez la case pour accepter les conditions." };
  if (formData.get("version") !== TERMS_VERSION) return { error: "Les conditions ont changé entre-temps. Rechargez la page pour lire la nouvelle version." };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/conditions/accepter");

  const { data: m } = await supabase
    .from("organization_members")
    .select("organization_id")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .order("created_at")
    .limit(1)
    .maybeSingle();

  const ok = await recordConsent({ userId: user.id, organizationId: m?.organization_id ?? null, subject: "terms", version: TERMS_VERSION });
  if (!ok) return { error: "Votre acceptation n'a pas pu être enregistrée. Réessayez dans un instant." };

  if (m?.organization_id) {
    const { audit } = await import("@/core/audit/log");
    await audit({ organizationId: m.organization_id, actorUserId: user.id, action: "account.terms_accepted", metadata: { terms_version: TERMS_VERSION } });
  }
  redirect("/");
}
