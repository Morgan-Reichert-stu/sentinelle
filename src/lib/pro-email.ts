import { z } from "zod";
import { FREE_EMAIL_PROVIDERS } from "@/ai/tools/lib/strings";

/** Adresse professionnelle uniquement : les messageries grand public sont refusées (connexion, liste d'attente, partenaires). */
export function proEmailError(email: string) {
  const domain = email.split("@")[1]?.toLowerCase() ?? "";
  return FREE_EMAIL_PROVIDERS.has(domain)
    ? `${domain} est une messagerie personnelle. Utilisez l'adresse de votre entreprise (ex. prenom@votre-entreprise.fr).`
    : null;
}

export const proEmail = z
  .email("Adresse email invalide")
  .transform((e) => e.trim().toLowerCase())
  .refine((e) => !proEmailError(e), { error: (i) => proEmailError(String(i.input)) ?? "Adresse invalide" });
