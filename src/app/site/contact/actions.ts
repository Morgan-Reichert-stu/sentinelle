"use server";

import { z } from "zod";
import { assessHuman } from "@/core/security/humanity";
import { limitByIp, TOO_MANY } from "@/core/security/rate-limit";
import { StaffError } from "@/core/staff/staff";
import { createTicket } from "@/core/support/tickets";
import { ticketRef } from "@/core/support/ticket-labels";
import { fail, done, type ActionResult } from "@/lib/action-state";

/**
 * Formulaire de contact du site public → ticket d'assistance de sorte « contact ».
 * Protections : détection des robots au rythme (HumanFields, sans rien demander), limite par adresse IP,
 * champs bornés. Aucun mail automatique n'est envoyé à l'adresse saisie (pas de relais de spam) :
 * la première réponse part quand l'équipe répond.
 */
const Input = z.object({
  name: z.string().trim().min(2, "Indiquez votre nom.").max(120),
  email: z.string().trim().max(320).email("Adresse mail invalide."),
  subject: z.string().trim().min(3, "Le sujet compte au moins 3 caractères.").max(200),
  message: z.string().trim().min(10, "Votre message compte au moins 10 caractères.").max(5000, "Votre message dépasse 5 000 caractères."),
});

export async function submitContact(_: ActionResult, form: FormData): Promise<ActionResult> {
  // Robot détecté : même réponse qu'un succès, rien n'est enregistré
  if ((await assessHuman(form, "contact")).bot) return done("Merci, votre message est bien parvenu à l'équipe Sentinelle. Nous vous répondrons par mail.");
  if (await limitByIp("contactIp")) return fail(TOO_MANY);
  const p = Input.safeParse({ name: form.get("name"), email: form.get("email"), subject: form.get("subject"), message: form.get("message") });
  if (!p.success) return fail(p.error.issues[0]?.message ?? "Vérifiez les champs du formulaire.");
  try {
    const t = await createTicket({
      kind: "contact",
      subject: p.data.subject,
      body: p.data.message,
      requesterName: p.data.name,
      requesterEmail: p.data.email.toLowerCase(),
    });
    return done(`Merci, votre message est bien parvenu à l'équipe Sentinelle (référence ${ticketRef(t.number)}). Nous vous répondrons à l'adresse indiquée.`);
  } catch (e) {
    return fail(e instanceof StaffError ? e.message : "Votre message n'a pas pu être envoyé. Réessayez dans un instant.");
  }
}
