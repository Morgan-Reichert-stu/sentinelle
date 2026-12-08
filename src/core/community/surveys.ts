import "server-only";
import { createHmac } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Session } from "@/core/auth/session";
import { QuestionsSchema, type Answers, type Audience, type Question, type SurveyStatus } from "./shared";

/**
 * CONSULTATIONS côté clients et agrégats côté équipe (tables surveys / survey_responses, migration 0035).
 * Lecture et écriture par le serveur uniquement (service_role), toujours après getSession() ou requireStaff().
 * Une seule réponse par personne : empreinte HMAC (survey_id:user_id) dans une colonne unique, y compris en anonyme.
 */
const db = () => createAdminClient() as unknown as SupabaseClient;

export type Survey = {
  id: string;
  title: string;
  description: string | null;
  audience: Audience;
  status: SurveyStatus;
  anonymous: boolean;
  opens_at: string | null;
  closes_at: string | null;
  questions: Question[];
  created_at: string;
};
export const SURVEY_COLUMNS = "id, title, description, audience, status, anonymous, opens_at, closes_at, questions, created_at";

// Clé dérivée du secret serveur (comme src/core/network/collective-alert.ts) : sans elle, impossible de relier
// une empreinte à une personne. Changer la clé du serveur rouvrirait la possibilité de répondre une 2e fois.
export const respondentHash = (surveyId: string, userId: string) =>
  createHmac("sha256", `survey:${process.env.SUPABASE_SERVICE_ROLE_KEY ?? ""}`).update(`${surveyId}:${userId}`).digest("hex");

const audienceOf = (session: Session): Audience => (session.organization.kind === "company" ? "companies" : "partners");

/** La consultation est-elle ouverte en ce moment ? */
export function isLive(s: Pick<Survey, "status" | "opens_at" | "closes_at">, now = Date.now()): boolean {
  return s.status === "open" && (!s.opens_at || new Date(s.opens_at).getTime() <= now) && (!s.closes_at || new Date(s.closes_at).getTime() > now);
}

function normalize(row: Record<string, unknown>): Survey {
  const q = QuestionsSchema.safeParse(row.questions);
  return { ...(row as Survey), questions: q.success ? q.data : [] };
}

// Consultations ouvertes, par public : lues au plus toutes les 30 s (l'encart est rendu à chaque chargement de la console)
const liveCache = new Map<Audience, { at: number; list: Survey[] }>();
const TTL = 30_000;

async function liveSurveys(audience: Audience): Promise<Survey[]> {
  const hit = liveCache.get(audience);
  if (hit && Date.now() - hit.at < TTL) return hit.list.filter((s) => isLive(s));
  const now = new Date().toISOString();
  const { data, error } = await db()
    .from("surveys")
    .select(SURVEY_COLUMNS)
    .eq("status", "open")
    .in("audience", ["all", audience])
    .or(`closes_at.is.null,closes_at.gt.${now}`)
    .order("created_at", { ascending: false })
    .limit(10);
  if (error) return hit?.list.filter((s) => isLive(s)) ?? [];
  const list = (data ?? []).map(normalize).filter((s) => s.questions.length > 0);
  liveCache.set(audience, { at: Date.now(), list });
  return list.filter((s) => isLive(s));
}

/** Consultations ouvertes qui visent le public de la personne et auxquelles elle n'a pas encore répondu. */
export async function pendingSurveysFor(session: Session): Promise<Survey[]> {
  const live = await liveSurveys(audienceOf(session));
  if (!live.length) return [];
  const hashes = live.map((s) => respondentHash(s.id, session.userId));
  const { data: done } = await db().from("survey_responses").select("respondent_hash").in("respondent_hash", hashes);
  const answered = new Set((done ?? []).map((r: { respondent_hash: string }) => r.respondent_hash));
  return live.filter((s, i) => !answered.has(hashes[i]));
}

/** Consultation à afficher à une personne : null si elle ne la vise pas. `answered` si elle a déjà répondu. */
export async function surveyForRespondent(session: Session, id: string): Promise<{ survey: Survey; answered: boolean } | null> {
  const { data } = await db().from("surveys").select(SURVEY_COLUMNS).eq("id", id).neq("status", "draft").maybeSingle();
  if (!data) return null;
  const survey = normalize(data);
  if (survey.audience !== "all" && survey.audience !== audienceOf(session)) return null;
  const { count } = await db().from("survey_responses").select("id", { count: "exact", head: true }).eq("respondent_hash", respondentHash(id, session.userId));
  return { survey, answered: (count ?? 0) > 0 };
}

/** Contrôle les réponses d'après les questions. Renvoie les réponses nettoyées ou un message d'erreur par question. */
export function validateAnswers(questions: Question[], form: FormData): { answers: Answers } | { errors: Record<string, string> } {
  const answers: Answers = {};
  const errors: Record<string, string> = {};
  for (const q of questions) {
    const key = `q_${q.id}`;
    if (q.type === "text") {
      const v = String(form.get(key) ?? "").trim().slice(0, 2000);
      if (v) answers[q.id] = v;
    } else if (q.type === "rating") {
      const raw = String(form.get(key) ?? "");
      const n = Number(raw);
      if (raw && (!Number.isInteger(n) || n < 1 || n > 5)) errors[q.id] = "Choisissez une note de 1 à 5.";
      else if (raw) answers[q.id] = n;
    } else if (q.type === "choice") {
      const v = String(form.get(key) ?? "");
      if (v && !q.options?.includes(v)) errors[q.id] = "Option inconnue.";
      else if (v) answers[q.id] = v;
    } else {
      const vs = form.getAll(key).map(String);
      if (vs.some((v) => !q.options?.includes(v))) errors[q.id] = "Option inconnue.";
      else if (vs.length) answers[q.id] = [...new Set(vs)];
    }
    if (q.required && answers[q.id] === undefined && !errors[q.id]) errors[q.id] = "Cette question est obligatoire.";
  }
  return Object.keys(errors).length ? { errors } : { answers };
}

/** Enregistre une réponse. « duplicate » si la personne a déjà répondu (contrainte unique). */
export async function saveResponse(session: Session, survey: Survey, answers: Answers): Promise<"ok" | "duplicate" | "error"> {
  const day = new Date();
  day.setUTCHours(0, 0, 0, 0);
  const row = {
    survey_id: survey.id,
    respondent_hash: respondentHash(survey.id, session.userId),
    answers,
    // Anonyme : ni organisation, ni personne, et date arrondie au jour (pas de recoupement par l'heure)
    organization_id: survey.anonymous ? null : session.organization.id,
    user_id: survey.anonymous ? null : session.userId,
    ...(survey.anonymous ? { created_at: day.toISOString() } : {}),
  };
  const { error } = await db().from("survey_responses").insert(row);
  if (!error) return "ok";
  return error.code === "23505" ? "duplicate" : "error";
}

// --- Agrégats (console d'équipe) -------------------------------------------------
export type ResponseRow = { answers: Answers; created_at: string; organization_id: string | null };

export type QuestionResult =
  | { question: Question; answered: number; kind: "options"; rows: { option: string; n: number; pct: number }[] }
  | { question: Question; answered: number; kind: "rating"; average: number | null; rows: { option: string; n: number; pct: number }[] }
  | { question: Question; answered: number; kind: "text"; texts: { text: string; at: string; org: string | null }[] };

/** Résultats par question : effectifs et pourcentages (sur les personnes ayant répondu à la question). */
export function aggregate(questions: Question[], responses: ResponseRow[], orgNames: Map<string, string> = new Map()): QuestionResult[] {
  const pct = (n: number, d: number) => (d ? Math.round((n / d) * 1000) / 10 : 0);
  return questions.map((q) => {
    const given = responses.filter((r) => r.answers?.[q.id] !== undefined);
    const answered = given.length;
    if (q.type === "text") {
      const texts = given.map((r) => ({ text: String(r.answers[q.id]), at: r.created_at, org: r.organization_id ? orgNames.get(r.organization_id) ?? null : null }));
      return { question: q, answered, kind: "text", texts };
    }
    if (q.type === "rating") {
      const values = given.map((r) => Number(r.answers[q.id])).filter((n) => n >= 1 && n <= 5);
      const rows = [5, 4, 3, 2, 1].map((v) => {
        const n = values.filter((x) => x === v).length;
        return { option: `${v} / 5`, n, pct: pct(n, values.length) };
      });
      const average = values.length ? Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10 : null;
      return { question: q, answered, kind: "rating", average, rows };
    }
    const rows = (q.options ?? []).map((o) => {
      const n = given.filter((r) => {
        const v = r.answers[q.id];
        return Array.isArray(v) ? v.includes(o) : v === o;
      }).length;
      return { option: o, n, pct: pct(n, answered) };
    });
    return { question: q, answered, kind: "options", rows };
  });
}

/** Toutes les réponses d'une consultation (paginées par 1 000 : limite de PostgREST). */
export async function allResponses(surveyId: string): Promise<ResponseRow[]> {
  const out: ResponseRow[] = [];
  for (let from = 0; from < 50_000; from += 1000) {
    const { data, error } = await db()
      .from("survey_responses")
      .select("answers, created_at, organization_id")
      .eq("survey_id", surveyId)
      .order("created_at", { ascending: true })
      .range(from, from + 999);
    if (error) throw new Error(error.message);
    out.push(...((data ?? []) as ResponseRow[]));
    if (!data || data.length < 1000) break;
  }
  return out;
}

const csvCell = (v: unknown) => {
  let s = v == null ? "" : String(v);
  // Neutralise les formules dans un tableur (=, +, -, @)
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
};

/** Export CSV : une ligne par réponse, une colonne par question. Anonyme : ni entreprise ni heure. */
export function responsesCsv(survey: Survey, responses: ResponseRow[], orgNames: Map<string, string>): string {
  const head = ["Date", ...(survey.anonymous ? [] : ["Organisation"]), ...survey.questions.map((q) => q.label)];
  const lines = responses.map((r) => {
    const cells: unknown[] = [survey.anonymous ? r.created_at.slice(0, 10) : r.created_at];
    if (!survey.anonymous) cells.push(r.organization_id ? orgNames.get(r.organization_id) ?? r.organization_id : "");
    for (const q of survey.questions) {
      const v = r.answers?.[q.id];
      cells.push(Array.isArray(v) ? v.join(" | ") : v);
    }
    return cells.map(csvCell).join(";");
  });
  return `﻿${[head.map(csvCell).join(";"), ...lines].join("\r\n")}\r\n`;
}

/** Noms des organisations (consultations non anonymes seulement). */
export async function orgNamesOf(ids: string[]): Promise<Map<string, string>> {
  const unique = [...new Set(ids)].slice(0, 2000);
  if (!unique.length) return new Map();
  const { data } = await db().from("organizations").select("id, name").in("id", unique);
  return new Map((data ?? []).map((o: { id: string; name: string }) => [o.id, o.name]));
}
