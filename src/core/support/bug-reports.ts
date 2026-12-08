"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { staffDb } from "@/core/staff/db";
import { clientIp } from "@/core/security/client-ip";
import { isLimited } from "@/core/security/rate-limit";
import { scrub, scrubPath } from "./scrub";
import { createTicket } from "./tickets";

/**
 * « Signaler un problème » en un clic. Ce qui est gardé : la page, le message libre (facultatif), l'erreur
 * (message, référence), le fil des 40 dernières actions ANONYMISÉ, l'écran et le navigateur.
 * Jamais : identifiant de personne, adresse mail, valeur saisie. L'entreprise n'est jointe que si la personne
 * coche « Je peux être recontacté » ET qu'elle est connectée.
 */
const Crumb = z.object({
  t: z.number().int().min(0).max(7 * 86_400_000),
  type: z.enum(["route", "click", "submit", "error", "fetch"]),
  msg: z.string().max(300),
});

const Input = z.object({
  route: z.string().max(300),
  message: z.string().max(2000).optional().default(""),
  contact: z.boolean().optional().default(false),
  error: z
    .object({ message: z.string().max(500).optional(), digest: z.string().max(100).optional(), stack: z.string().max(300).optional() })
    .nullable()
    .optional(),
  breadcrumbs: z.array(Crumb).max(40),
  context: z.object({
    viewport: z.string().max(30).optional(),
    ua: z.string().max(300).optional(),
    lang: z.string().max(20).optional(),
  }),
});

export type BugReportInput = z.input<typeof Input>;
export type BugReportResult = { ok: boolean; message: string };

export async function submitBugReport(raw: BugReportInput): Promise<BugReportResult> {
  // Taille totale bornée avant toute analyse (30 Ko pour le fil d'actions, 40 Ko en tout)
  let size = 0;
  try {
    size = JSON.stringify(raw).length;
  } catch {
    return { ok: false, message: "Signalement illisible." };
  }
  if (size > 40_000 || JSON.stringify(raw?.breadcrumbs ?? []).length > 30_000) return { ok: false, message: "Signalement trop volumineux." };

  const parsed = Input.safeParse(raw);
  if (!parsed.success) return { ok: false, message: "Signalement illisible." };
  const v = parsed.data;

  if (await isLimited("publicLookupIp", await clientIp())) {
    return { ok: false, message: "Trop de signalements depuis votre connexion. Réessayez dans une minute." };
  }

  let organizationId: string | null = null;
  let requesterUserId: string | null = null;
  if (v.contact) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data: m } = await supabase
        .from("organization_members")
        .select("organization_id")
        .eq("user_id", user.id)
        .eq("is_active", true)
        .order("created_at")
        .limit(1)
        .maybeSingle();
      organizationId = m?.organization_id ?? null;
      requesterUserId = organizationId ? user.id : null;
    }
  }

  const row = {
    route: scrubPath(v.route),
    message: v.message ? scrub(v.message, 2000) : null,
    error: v.error
      ? { message: v.error.message ? scrub(v.error.message, 500) : null, digest: v.error.digest ? v.error.digest.replace(/[^\w-]/g, "").slice(0, 100) : null, stack: v.error.stack ? scrub(v.error.stack, 300) : null }
      : null,
    breadcrumbs: v.breadcrumbs.map((c) => ({ t: c.t, type: c.type, msg: scrub(c.msg, 300) })),
    context: {
      viewport: v.context.viewport ? v.context.viewport.replace(/[^\dx]/g, "").slice(0, 20) : null,
      ua: v.context.ua ? scrub(v.context.ua, 300) : null,
      lang: v.context.lang ? v.context.lang.replace(/[^\w-]/g, "").slice(0, 20) : null,
      release: (process.env.VERCEL_GIT_COMMIT_SHA ?? "local").slice(0, 12),
    },
    organization_id: organizationId,
  };

  const { data: bug, error } = await staffDb().from("bug_reports").insert(row).select("id").single();
  if (error || !bug) {
    console.error("[bug-report] enregistrement impossible", error?.message);
    return { ok: false, message: "Le signalement n'a pas pu être envoyé. Réessayez dans un instant." };
  }
  // Chaque signalement ouvre aussi un ticket d'assistance (sorte « bug ») lié au signalement.
  // Il n'est visible du client (Aide et support) que s'il a accepté d'être recontacté.
  try {
    await createTicket({
      kind: "bug",
      subject: `Problème signalé sur ${row.route || "une page"}`.slice(0, 200),
      body: row.message ?? (row.error?.message ? `Erreur : ${row.error.message}` : "(signalement sans message)"),
      priority: row.error ? "high" : "normal",
      organizationId,
      requesterUserId,
      bugReportId: bug.id,
    });
  } catch (e) {
    console.error("[bug-report] ticket non créé", e instanceof Error ? e.message : e);
  }
  return { ok: true, message: "Merci, votre signalement a bien été envoyé à l'équipe Sentinelle." };
}
