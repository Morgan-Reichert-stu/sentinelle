"use server";

import { issueFormTicket } from "./humanity";

const FORMS = new Set(["login-code", "login-password", "partner-code", "client-code", "waitlist"]);

/** Ticket signé remis au formulaire à son affichage (sert à mesurer le temps passé dessus). */
export async function getFormTicket(formId: string): Promise<string> {
  return FORMS.has(formId) ? issueFormTicket(formId) : "";
}
