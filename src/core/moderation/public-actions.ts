"use server";

import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { staffDb } from "@/core/staff/db";
import { sanctionGuard } from "@/core/staff/sanctions";
import { badgeProfile } from "@/core/badge/badge";
import { assessHuman } from "@/core/security/humanity";
import { limitByIp, TOO_MANY } from "@/core/security/rate-limit";
import { clientIp } from "@/core/security/client-ip";
import { ipHash } from "@/core/security/shield";
import { done, fail, type ActionResult } from "@/lib/action-state";
import { isDuplicateReport, recordCommunityReport, REPORT_REASONS } from "./community";
import { runEscalation } from "./escalation";
import { appealState, fileAppeal } from "./appeals";

/**
 * Actions côté clients et visiteurs : signaler une fiche, faire appel d'une sanction.
 * Aucune action de la console d'équipe ici (voir src/app/(staff)/admin/_actions/moderation.ts).
 */

const ReportInput = z.object({
  slug: z.string().min(1).max(120).regex(/^[a-z0-9-]+$/),
  origin: z.enum(["public_page", "organization"]),
  reason: z.enum(REPORT_REASONS),
  details: z.string().trim().max(2000).optional(),
});

const THANKS = "Merci. Votre signalement a été transmis à l'équipe Sentinelle, qui va l'examiner. Il reste confidentiel : l'entreprise ne saura pas qui l'a fait.";

export async function reportCommunity(_: ActionResult, form: FormData): Promise<ActionResult> {
  const parsed = ReportInput.safeParse({
    slug: String(form.get("slug") ?? ""),
    origin: String(form.get("origin") ?? ""),
    reason: String(form.get("reason") ?? ""),
    details: String(form.get("details") ?? "") || undefined,
  });
  if (!parsed.success) return fail("Choisissez un motif (et, si besoin, précisez en 2 000 caractères au plus).");
  const p = parsed.data;

  // Robot : réponse « réussie » sans effet (il croit avoir réussi)
  if ((await assessHuman(form, "community-report")).bot) return done(THANKS);
  if (await limitByIp("communityReportIp")) return fail(TOO_MANY);

  // Personne connectée (facultatif sur la fiche publique, obligatoire depuis la console)
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  let reporterOrgId: string | null = null;
  if (user) {
    const { data: m } = await staffDb()
      .from("organization_members")
      .select("organization_id")
      .eq("user_id", user.id)
      .eq("is_active", true)
      .order("created_at")
      .limit(1)
      .maybeSingle();
    reporterOrgId = (m?.organization_id as string | undefined) ?? null;
  }
  if (p.origin === "organization" && !reporterOrgId) return fail("Connectez-vous à votre espace pour signaler cette entreprise.");
  if (reporterOrgId) {
    const blocked = await sanctionGuard(reporterOrgId, "network");
    if (blocked) return fail(blocked);
  }

  // Cible : une fiche publique visible (fiche publique) ou une entreprise du réseau (console)
  const db = staffDb();
  const { data: target } = await db.from("organizations").select("id").eq("slug", p.slug).maybeSingle();
  if (!target) return fail("Fiche introuvable.");
  if (p.origin === "public_page" && !(await badgeProfile(p.slug))) return fail("Fiche introuvable.");
  if (target.id === reporterOrgId) return fail("Vous ne pouvez pas signaler votre propre entreprise.");

  const reporterHash = ipHash(await clientIp());
  if (await isDuplicateReport({ targetId: target.id as string, reporterHash, reporterUserId: user?.id ?? null })) {
    return done("Votre signalement de cette fiche a déjà été reçu ces dernières 24 heures. L'équipe Sentinelle l'examine.");
  }
  try {
    await recordCommunityReport({
      targetType: p.origin,
      targetId: target.id as string,
      reason: p.reason,
      details: p.details || null,
      reporterOrgId,
      reporterUserId: user?.id ?? null,
      reporterHash,
    });
  } catch (e) {
    console.error("[community] signalement non enregistré", e instanceof Error ? e.message : e);
    return fail("Le signalement n'a pas pu être enregistré. Réessayez dans un instant.");
  }
  // Escalade de l'entreprise signalée, après la réponse (ne ralentit pas la personne)
  const orgId = target.id as string;
  after(() => runEscalation(orgId).then(() => undefined).catch((e) => console.error("[escalation]", e instanceof Error ? e.message : e)));
  return done(THANKS);
}

const AppealInput = z.object({ message: z.string().trim().min(10).max(4000) });

export async function submitAppeal(_: ActionResult, form: FormData): Promise<ActionResult> {
  const parsed = AppealInput.safeParse({ message: String(form.get("message") ?? "") });
  if (!parsed.success) return fail("Expliquez votre demande en 10 caractères au moins (4 000 au plus).");
  const st = await appealState();
  if (!st) return fail("Connectez-vous avec un compte de votre entreprise pour faire appel.");
  if (!st.sanction) return fail("Aucune sanction n'est en cours pour votre entreprise.");
  if (!st.allowed) return fail("Seul le dirigeant ou un administrateur de votre entreprise peut faire appel.");
  if (st.pending) return fail("Une demande d'appel est déjà en cours d'examen. Vous recevrez la réponse par mail.");
  try {
    const r = await fileAppeal({ userId: st.userId, organizationId: st.organizationId, sanctionId: st.sanction.id, message: parsed.data.message });
    if (r === "pending") return fail("Une demande d'appel est déjà en cours d'examen. Vous recevrez la réponse par mail.");
    if (r === "already") return fail("Cette décision a déjà fait l'objet d'un appel. Pour un élément nouveau, contactez l'équipe Sentinelle.");
  } catch (e) {
    console.error("[appeals] dépôt impossible", e instanceof Error ? e.message : e);
    return fail("Votre demande n'a pas pu être enregistrée. Réessayez dans un instant.");
  }
  revalidatePath("/compte-suspendu");
  revalidatePath("/lecture-seule");
  revalidatePath("/reseau");
  return done("Votre appel est enregistré. Une personne de l'équipe Sentinelle qui n'a pas pris la décision va l'examiner ; vous recevrez la réponse par mail.");
}
