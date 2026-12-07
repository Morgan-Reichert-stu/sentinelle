import "server-only";
import { z } from "zod";

/**
 * Variables d'environnement serveur, validées au démarrage.
 * Toute variable manquante fait échouer tôt et clairement.
 */
const schema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  ANTHROPIC_API_KEY: z.string().optional().default(""),
  AI_MODEL: z.string().default("claude-opus-5-5"),
  // Pause entre deux étapes d'analyse (effet « enquête en direct »). Vide = aucune pause.
  INVESTIGATION_STEP_DELAY_MS: z.coerce.number().int().min(0).max(5000).optional().default(0),
  // Sécurité des comptes (vides en local : CAPTCHA ignoré, mails vers Mailpit)
  TURNSTILE_SECRET_KEY: z.string().optional().default(""),
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: z.string().optional().default(""),
  BREVO_API_KEY: z.string().optional().default(""),
  // SMTP (Brevo : smtp-relay.brevo.com, port 587, identifiant « …@smtp-brevo.com », mot de passe = clé SMTP)
  SMTP_HOST: z.string().optional().default(""),
  SMTP_PORT: z.coerce.number().optional().default(587),
  SMTP_USER: z.string().optional().default(""),
  SMTP_PASS: z.string().optional().default(""),
  MAIL_FROM: z.string().optional().default("securite@localhost"),
  APP_URL: z.string().optional().default("http://localhost:3000"),
  // API Sirene de l'INSEE (portail-api.insee.fr) : secours de l'API Recherche d'entreprises
  INSEE_API_KEY: z.string().optional().default(""),
  // Secret des tâches planifiées (Vercel Cron : en-tête « Authorization: Bearer <secret> »). Vide = routes /api/cron/* en 404.
  CRON_SECRET: z.string().optional().default(""),
  ENABLE_RDAP: z
    .string()
    .default("true")
    .transform((v) => v === "true"),
});

export const env = schema.parse(process.env);

// En production : signaler tout de suite ce qui manque (sans bloquer le démarrage)
if (process.env.VERCEL_ENV === "production") {
  const missing = [
    !env.TURNSTILE_SECRET_KEY || !env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ? "CAPTCHA (TURNSTILE_*)" : null,
    !env.BREVO_API_KEY && !env.SMTP_HOST ? "envoi de mails (BREVO_API_KEY ou SMTP_*)" : null,
    env.APP_URL.includes("localhost") ? "APP_URL" : null,
    !env.CRON_SECRET ? "CRON_SECRET (reprise des analyses bloquées)" : null,
  ].filter(Boolean);
  if (missing.length) console.warn(`[env] production : configuration incomplète : ${missing.join(", ")}`);
}
