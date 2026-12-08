"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/core/auth/session";
import { readonlyGuard } from "@/core/staff/features";
import { isLive, saveResponse, surveyForRespondent, validateAnswers } from "@/core/community/surveys";
import { createAdminClient } from "@/lib/supabase/admin";

export type SurveyFormState = { ok?: boolean; message?: string; errors?: Record<string, string> } | undefined;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Réponse à une consultation. Ouverte à tous les rôles (c'est un avis, pas une action métier).
 * Une seule réponse par personne : contrainte unique sur l'empreinte (HMAC) côté base.
 */
export async function submitSurvey(_: SurveyFormState, form: FormData): Promise<SurveyFormState> {
  const session = await getSession();
  const id = String(form.get("survey_id") ?? "");
  if (!UUID.test(id)) return { message: "Consultation introuvable." };
  if (await readonlyGuard()) return { message: "Sentinelle est en maintenance : les réponses sont suspendues pour quelques minutes. Réessayez plus tard." };
  // 20 envois par 10 minutes et par personne (table rate_limits partagée ; base indisponible = on laisse passer)
  const { data: limited } = await createAdminClient().rpc("hit_rate_limit", { p_key: `surveyAnswer:${session.userId}`, p_window_seconds: 600, p_max: 20 });
  if (limited === true) return { message: "Trop d'envois en peu de temps. Patientez une minute." };
  const found = await surveyForRespondent(session, id);
  if (!found) return { message: "Cette consultation ne vous est pas adressée." };
  if (found.answered) return { ok: true, message: "Vous avez déjà répondu à cette consultation. Merci !" };
  if (!isLive(found.survey)) return { message: "Cette consultation est close : les réponses ne sont plus acceptées." };
  const checked = validateAnswers(found.survey.questions, form);
  if ("errors" in checked) return { errors: checked.errors, message: "Certaines réponses sont à compléter." };
  if (!Object.keys(checked.answers).length) return { message: "Répondez à au moins une question avant d'envoyer." };
  const r = await saveResponse(session, found.survey, checked.answers);
  if (r === "error") return { message: "L'envoi n'a pas abouti. Réessayez dans un instant." };
  // L'encart « Votre avis compte » disparaît
  revalidatePath("/", "layout");
  return { ok: true, message: r === "duplicate" ? "Vous avez déjà répondu à cette consultation. Merci !" : "Merci ! Votre réponse est enregistrée." };
}
