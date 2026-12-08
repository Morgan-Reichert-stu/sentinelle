"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { runStaffAction, logStaff, StaffError, type StaffActionResult } from "@/core/staff/staff";
import { staffDb, isUuid } from "@/core/staff/db";
import { COMPONENTS, QuestionsSchema, type IncidentStatus } from "@/core/community/shared";

/** Actions de la partie Communauté : consultations, notes de version, incidents (état du service). */
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

/**
 * « 2026-12-24T18:00 » (champ datetime-local, heure de Paris) → ISO ; vide → null.
 * Le serveur tourne en UTC : on retire le décalage de Paris à cette date (heure d'été comprise).
 */
function dateOrNull(v: string): string | null {
  if (!v) return null;
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(v)) throw new StaffError("Date invalide.");
  const asUtc = new Date(`${v}Z`);
  if (Number.isNaN(asUtc.getTime())) throw new StaffError("Date invalide.");
  const inZone = (tz: string) => new Date(asUtc.toLocaleString("en-US", { timeZone: tz })).getTime();
  return new Date(asUtc.getTime() - (inZone("Europe/Paris") - inZone("UTC"))).toISOString();
}

// =============================================================================
// Consultations
// =============================================================================
/** Forme comparable d'un questionnaire (jsonb réordonne les clés : on ne compare pas le JSON brut). */
function canonical(questions: unknown): string {
  const p = QuestionsSchema.safeParse(questions);
  return p.success ? JSON.stringify(p.data.map((x) => [x.id, x.type, x.label, x.options ?? [], x.required])) : "invalide";
}

const SurveyInput = z.object({
  title: z.string().min(3).max(140),
  description: z.string().max(2000),
  audience: z.enum(["all", "companies", "partners"]),
  anonymous: z.boolean(),
});

export async function saveSurvey(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "surveys.manage" }, async (staff) => {
    const id = str(form, "id");
    const p = SurveyInput.safeParse({ title: str(form, "title"), description: str(form, "description"), audience: str(form, "audience"), anonymous: str(form, "anonymous") === "true" });
    if (!p.success) throw new StaffError("Vérifiez le titre (3 à 140 caractères), la description et le public.");
    let questionsRaw: unknown;
    try {
      questionsRaw = JSON.parse(str(form, "questions") || "[]");
    } catch {
      throw new StaffError("Questions illisibles : rechargez la page.");
    }
    const q = QuestionsSchema.safeParse(questionsRaw);
    if (!q.success) throw new StaffError(q.error.issues.find((i) => i.code === "custom")?.message ?? "Chaque question doit avoir un intitulé (3 caractères au moins) ; les choix demandent au moins deux options.");
    if (new Set(q.data.map((x) => x.id)).size !== q.data.length) throw new StaffError("Questions en double : rechargez la page.");
    const closes = dateOrNull(str(form, "closes_at"));
    const db = staffDb();
    const row: Record<string, unknown> & { title: string; audience: string; anonymous: boolean; closes_at: string | null } = { ...p.data, description: p.data.description || null, questions: q.data, closes_at: closes, updated_at: new Date().toISOString() };

    if (!isUuid(id)) throw new StaffError("Consultation inconnue : rechargez la page.");
    const { data: before } = await db.from("surveys").select("status, title, audience, anonymous, questions, closes_at").eq("id", id).maybeSingle();
    if (closes && before?.status !== "closed" && new Date(closes).getTime() <= Date.now()) throw new StaffError("La date de clôture doit être dans le futur.");
    // Identifiant choisi par l'éditeur : première sauvegarde = création, les suivantes = mise à jour (pas de doublon)
    if (!before) {
      const { error } = await db.from("surveys").insert({ id, ...row, created_by: staff.userId });
      if (error) throw new StaffError("Enregistrement impossible.");
      await logStaff("survey.created", { type: "survey", id }, { after: { title: row.title, audience: row.audience, anonymous: row.anonymous, questions: q.data.length } }, staff.userId);
      revalidatePath("/admin/consultations");
      return "Brouillon enregistré. Ouvrez-le depuis la liste quand il est prêt.";
    }
    // Une fois lancée, le questionnaire, le public et l'anonymat sont figés : les résultats restent comparables
    if (before.status !== "draft") {
      const same = canonical(before.questions) === canonical(q.data) && before.audience === row.audience && before.anonymous === row.anonymous;
      if (!same) throw new StaffError("Consultation déjà lancée : seuls le titre, la description et la date de clôture sont modifiables. Dupliquez-la pour changer les questions.");
    }
    // Fermée : la date de clôture réelle est conservée
    if (before.status === "closed") row.closes_at = before.closes_at;
    const { error } = await db.from("surveys").update(row).eq("id", id);
    if (error) throw new StaffError("Enregistrement impossible.");
    await logStaff("survey.updated", { type: "survey", id }, { before: { title: before.title, closes_at: before.closes_at }, after: { title: row.title, closes_at: row.closes_at, questions: q.data.length } }, staff.userId);
    revalidatePath("/admin/consultations");
    revalidatePath(`/admin/consultations/${id}`);
    return "Consultation enregistrée.";
  });
}

export async function setSurveyStatus(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "surveys.manage" }, async (staff) => {
    const id = str(form, "id");
    const op = str(form, "op");
    if (!isUuid(id) || !["open", "close"].includes(op)) throw new StaffError("Données invalides.");
    const db = staffDb();
    const { data: s } = await db.from("surveys").select("status, opens_at, closes_at, questions").eq("id", id).maybeSingle();
    if (!s) throw new StaffError("Consultation introuvable.");
    const now = new Date().toISOString();
    let patch: Record<string, unknown>;
    if (op === "open") {
      // Réouverture après une clôture datée et dépassée : la date de clôture est retirée
      const closesPast = !!s.closes_at && new Date(s.closes_at).getTime() <= Date.now();
      if (s.status === "open" && !closesPast) throw new StaffError("Cette consultation est déjà ouverte.");
      if (!Array.isArray(s.questions) || !QuestionsSchema.safeParse(s.questions).success) throw new StaffError("Ajoutez au moins une question valide avant d'ouvrir.");
      patch = { status: "open", opens_at: s.opens_at ?? now, ...(closesPast ? { closes_at: null } : {}), updated_at: now };
    } else {
      if (s.status !== "open") throw new StaffError("Cette consultation n'est pas ouverte.");
      patch = { status: "closed", closes_at: now, updated_at: now };
    }
    const { error } = await db.from("surveys").update(patch).eq("id", id);
    if (error) throw new StaffError("Changement impossible.");
    await logStaff(op === "open" ? "survey.opened" : "survey.closed", { type: "survey", id }, { before: { status: s.status }, after: { status: patch.status } }, staff.userId);
    revalidatePath("/admin/consultations");
    revalidatePath(`/admin/consultations/${id}`);
    return op === "open" ? "Consultation ouverte : l'encart « Votre avis compte » s'affiche chez le public visé." : "Consultation fermée : plus aucune réponse n'est acceptée.";
  });
}

export async function duplicateSurvey(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "surveys.manage" }, async (staff) => {
    const id = str(form, "id");
    if (!isUuid(id)) throw new StaffError("Consultation inconnue.");
    const db = staffDb();
    const { data: s } = await db.from("surveys").select("title, description, audience, anonymous, questions").eq("id", id).maybeSingle();
    if (!s) throw new StaffError("Consultation introuvable.");
    const title = `${s.title} (copie)`.slice(0, 140);
    const { data, error } = await db.from("surveys").insert({ ...s, title, status: "draft", created_by: staff.userId }).select("id").single();
    if (error || !data) throw new StaffError("Duplication impossible.");
    await logStaff("survey.duplicated", { type: "survey", id: data.id }, { from: id }, staff.userId);
    revalidatePath("/admin/consultations");
    return "Copie créée en brouillon.";
  });
}

export async function deleteSurveyDraft(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "surveys.manage" }, async (staff) => {
    const id = str(form, "id");
    if (!isUuid(id)) throw new StaffError("Consultation inconnue.");
    const db = staffDb();
    const { data: s } = await db.from("surveys").select("status, title").eq("id", id).maybeSingle();
    if (!s) throw new StaffError("Consultation introuvable.");
    if (s.status !== "draft") throw new StaffError("Seul un brouillon peut être supprimé ; une consultation lancée se ferme.");
    const { error } = await db.from("surveys").delete().eq("id", id).eq("status", "draft");
    if (error) throw new StaffError("Suppression impossible.");
    await logStaff("survey.deleted", { type: "survey", id }, { before: { title: s.title } }, staff.userId);
    revalidatePath("/admin/consultations");
    return "Brouillon supprimé.";
  });
}

// =============================================================================
// Notes de version
// =============================================================================
const ReleaseInput = z.object({
  title: z.string().min(3).max(140),
  body: z.string().max(8000),
  category: z.enum(["nouveau", "amelioration", "correction", "securite"]),
  audience: z.enum(["all", "companies", "partners"]),
});

function revalidateReleases() {
  revalidatePath("/admin/nouveautes");
  revalidatePath("/nouveautes");
}

export async function saveRelease(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "releases.manage" }, async (staff) => {
    const id = str(form, "id");
    const p = ReleaseInput.safeParse({ title: str(form, "title"), body: str(form, "body"), category: str(form, "category"), audience: str(form, "audience") });
    if (!p.success) throw new StaffError("Vérifiez le titre (3 à 140 caractères), la catégorie et le public.");
    if (/\[[^\]]*\](?!\()/.test(p.data.title + p.data.body)) throw new StaffError("Remplacez les éléments entre [crochets] avant d'enregistrer.");
    const db = staffDb();
    const row = { ...p.data, updated_at: new Date().toISOString() };
    if (!isUuid(id)) throw new StaffError("Note inconnue : rechargez la page.");
    const { data: before } = await db.from("release_notes").select("title, category, audience, published_at").eq("id", id).maybeSingle();
    if (!before) {
      const { error } = await db.from("release_notes").insert({ id, ...row, created_by: staff.userId });
      if (error) throw new StaffError("Enregistrement impossible.");
      await logStaff("release.created", { type: "release_note", id }, { after: { title: row.title, category: row.category } }, staff.userId);
      revalidateReleases();
      return "Brouillon enregistré. Publiez-le depuis la liste.";
    }
    const { error } = await db.from("release_notes").update(row).eq("id", id);
    if (error) throw new StaffError("Enregistrement impossible.");
    await logStaff("release.updated", { type: "release_note", id }, { before, after: { title: row.title, category: row.category, audience: row.audience } }, staff.userId);
    revalidateReleases();
    return before.published_at ? "Note modifiée (déjà publiée : la page Nouveautés est à jour)." : "Brouillon enregistré.";
  });
}

export async function setReleasePublished(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "releases.manage" }, async (staff) => {
    const id = str(form, "id");
    const publish = str(form, "publish") === "true";
    if (!isUuid(id)) throw new StaffError("Note inconnue.");
    const db = staffDb();
    const { data: before } = await db.from("release_notes").select("published_at, title").eq("id", id).maybeSingle();
    if (!before) throw new StaffError("Note introuvable.");
    const published_at = publish ? new Date().toISOString() : null;
    const { error } = await db.from("release_notes").update({ published_at }).eq("id", id);
    if (error) throw new StaffError("Changement impossible.");
    await logStaff(publish ? "release.published" : "release.unpublished", { type: "release_note", id }, { before: { published_at: before.published_at }, after: { published_at } }, staff.userId);
    revalidateReleases();
    return publish ? "Note publiée sur la page Nouveautés." : "Note retirée de la page Nouveautés (gardée en brouillon).";
  });
}

// =============================================================================
// Incidents et état du service
// =============================================================================
const STATUSES = ["investigating", "identified", "monitoring", "resolved"] as const;

/** Texte du bandeau « Incident » de la console : dernière mise à jour + renvoi vers /statut. */
function bannerBody(update: string) {
  return `${update.slice(0, 1700)}\n\nSuivez l'évolution sur la page « État du service » (/statut). En attendant, vérifiez par téléphone, auprès d'un contact connu, toute demande de changement de coordonnées bancaires.`;
}

function revalidateStatus(id?: string) {
  revalidatePath("/admin/incidents");
  if (id) revalidatePath(`/admin/incidents/${id}`);
  revalidatePath("/admin/annonces");
  revalidatePath("/statut");
}

const IncidentInput = z.object({
  title: z.string().min(3).max(140),
  impact: z.enum(["minor", "major", "critical"]),
  components: z.array(z.enum(COMPONENTS as [string, ...string[]])).min(1),
  body: z.string().min(3).max(4000),
  started_at: z.string().optional(),
});

export async function declareIncident(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "incidents.manage" }, async (staff) => {
    const p = IncidentInput.safeParse({
      title: str(form, "title"),
      impact: str(form, "impact"),
      components: form.getAll("components").map(String),
      body: str(form, "body"),
      started_at: str(form, "started_at") || undefined,
    });
    if (!p.success) throw new StaffError("Indiquez un titre, l'impact, au moins un service touché et un premier message public.");
    const started = p.data.started_at ? dateOrNull(p.data.started_at)! : new Date().toISOString();
    if (new Date(started).getTime() > Date.now() + 60_000) throw new StaffError("Le début de l'incident ne peut pas être dans le futur.");
    const db = staffDb();
    // Bandeau « Incident » dans les consoles (entreprises et partenaires), retiré à la résolution
    const { data: ann, error: annErr } = await db
      .from("announcements")
      .insert({ audience: "console", tone: "incident", title: `Incident en cours : ${p.data.title}`.slice(0, 140), body: bannerBody(p.data.body), starts_at: new Date().toISOString(), created_by: staff.userId, template_key: "incident" })
      .select("id")
      .single();
    if (annErr) console.error("[incidents] bandeau non créé", annErr.message);
    const { data, error } = await db
      .from("incidents")
      .insert({ title: p.data.title, impact: p.data.impact, components: p.data.components, status: "investigating", started_at: started, announcement_id: ann?.id ?? null, created_by: staff.userId })
      .select("id")
      .single();
    if (error || !data) {
      if (ann?.id) await db.from("announcements").update({ ends_at: new Date().toISOString() }).eq("id", ann.id);
      throw new StaffError("Déclaration impossible.");
    }
    await db.from("incident_updates").insert({ incident_id: data.id, status: "investigating", body: p.data.body, created_by: staff.userId });
    await logStaff("incident.declared", { type: "incident", id: data.id }, { after: { title: p.data.title, impact: p.data.impact, components: p.data.components }, announcement: ann?.id ?? null }, staff.userId);
    revalidateStatus(data.id);
    return ann?.id ? "Incident déclaré : page « État du service » et bandeau des consoles à jour (sous 30 secondes)." : "Incident déclaré sur la page « État du service ». Le bandeau des consoles n'a pas pu être créé : publiez-le dans Annonces.";
  });
}

export async function postIncidentUpdate(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "incidents.manage" }, async (staff) => {
    const id = str(form, "id");
    const status = str(form, "status") as IncidentStatus;
    const body = str(form, "body");
    if (!isUuid(id) || !STATUSES.includes(status)) throw new StaffError("Données invalides.");
    if (body.length < 3 || body.length > 4000) throw new StaffError("Écrivez le message public (3 à 4 000 caractères).");
    const db = staffDb();
    const { data: inc } = await db.from("incidents").select("status, title, announcement_id").eq("id", id).maybeSingle();
    if (!inc) throw new StaffError("Incident introuvable.");
    if (inc.status === "resolved") throw new StaffError("Incident déjà résolu : rédigez plutôt le bilan.");
    const now = new Date().toISOString();
    const resolved = status === "resolved";
    const { error } = await db.from("incidents").update({ status, resolved_at: resolved ? now : null }).eq("id", id);
    if (error) throw new StaffError("Mise à jour impossible.");
    await db.from("incident_updates").insert({ incident_id: id, status, body, created_by: staff.userId });
    if (inc.announcement_id) {
      // Résolu : le bandeau est retiré ; sinon il reprend la dernière mise à jour
      await db.from("announcements").update(resolved ? { ends_at: now } : { body: bannerBody(body) }).eq("id", inc.announcement_id);
    }
    await logStaff(resolved ? "incident.resolved" : "incident.updated", { type: "incident", id }, { before: { status: inc.status }, after: { status } }, staff.userId);
    revalidateStatus(id);
    return resolved ? "Incident résolu : le bandeau des consoles est retiré. Pensez au bilan." : "Mise à jour publiée.";
  });
}

export async function savePostmortem(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "incidents.manage" }, async (staff) => {
    const id = str(form, "id");
    const text = str(form, "postmortem");
    if (!isUuid(id)) throw new StaffError("Incident inconnu.");
    if (text.length > 8000) throw new StaffError("Bilan trop long (8 000 caractères au plus).");
    const db = staffDb();
    const { data: inc } = await db.from("incidents").select("status, postmortem").eq("id", id).maybeSingle();
    if (!inc) throw new StaffError("Incident introuvable.");
    if (inc.status !== "resolved") throw new StaffError("Le bilan se rédige une fois l'incident résolu.");
    const { error } = await db.from("incidents").update({ postmortem: text || null }).eq("id", id);
    if (error) throw new StaffError("Enregistrement impossible.");
    await logStaff("incident.postmortem", { type: "incident", id }, { before: { length: inc.postmortem?.length ?? 0 }, after: { length: text.length } }, staff.userId);
    revalidateStatus(id);
    return text ? "Bilan publié sur la page « État du service »." : "Bilan retiré.";
  });
}
