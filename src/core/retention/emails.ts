import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * CONSERVATION — efface le texte des mails plus vieux que `days` jours.
 * Gardés tels quels : les mails liés à une alerte encore ouverte ou à une fraude confirmée
 * (utiles à la banque, à l'assureur et à la plainte). L'en-tête du mail et les constats restent.
 */
export const ERASED = (days: number) => `[Contenu effacé après ${days} jours — règle de conservation]`;

export async function eraseOldEmailBodies(days: number, batch = 500) {
  if (days <= 0) return { erased: 0, kept: 0, disabled: true };
  const db = createAdminClient();
  const cutoff = new Date(Date.now() - days * 86_400_000).toISOString();
  const { data: old, error } = await db.from("emails").select("id").lt("received_at", cutoff).is("body_erased_at", null).order("received_at").limit(batch);
  if (error) throw new Error(`Mails illisibles : ${error.message}`);
  const ids = (old ?? []).map((e) => e.id);
  if (!ids.length) return { erased: 0, kept: 0, disabled: false };
  const { data: held } = await db.from("alerts").select("entity_id").eq("entity_type", "email").in("entity_id", ids).in("status", ["open", "fraud"]);
  const keep = new Set((held ?? []).map((a) => a.entity_id));
  const erase = ids.filter((id) => !keep.has(id));
  if (erase.length) {
    const { error: writeError } = await db.from("emails").update({ body_text: ERASED(days), body_erased_at: new Date().toISOString() }).in("id", erase).is("body_erased_at", null);
    if (writeError) throw new Error(`Effacement impossible : ${writeError.message}`);
  }
  return { erased: erase.length, kept: keep.size, disabled: false };
}
