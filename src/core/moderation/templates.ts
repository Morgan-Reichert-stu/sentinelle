import "server-only";
import { staffDb } from "@/core/staff/db";
import type { SanctionKind } from "@/core/staff/permissions";

/**
 * MODÈLES DE LA MODÉRATION (table moderation_templates) :
 *  - « decision » : texte type d'une décision (note de traitement d'un signalement, réponse à un appel) ;
 *  - « motif »    : motif type d'une sanction, avec le type de sanction suggéré.
 * Lus par la console après requireStaff ; modifiés avec le droit tickets.templates (admin).
 */
export type TemplateKind = "decision" | "motif";
export type ModerationTemplate = { id: string; kind: TemplateKind; title: string; body: string; sanction_kind: SanctionKind | null; updated_at: string };

export async function listTemplates(kind?: TemplateKind): Promise<ModerationTemplate[]> {
  let q = staffDb().from("moderation_templates").select("id, kind, title, body, sanction_kind, updated_at").order("title").limit(200);
  if (kind) q = q.eq("kind", kind);
  const { data } = await q;
  return (data ?? []) as ModerationTemplate[];
}
