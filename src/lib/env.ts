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
  INVESTIGATION_STEP_DELAY_MS: z.coerce.number().int().min(0).max(5000).default(600),
  DEMO_MODE: z
    .string()
    .default("false")
    .transform((v) => v === "true"),
  ENABLE_RDAP: z
    .string()
    .default("true")
    .transform((v) => v === "true"),
  // Pool d'agents (migrations 0018-0020) : les enquêtes sont menées par les 7 agents.
  // Désactivé par défaut : sans ces migrations en base, l'enquêteur classique reste en place.
  AGENT_POOL: z
    .string()
    .default("false")
    .transform((v) => v === "true"),
  // Veille des menaces : secret du planificateur pour /api/cron/threat-watch (vide = route fermée).
  CRON_SECRET: z.string().optional().default(""),
  // Second facteur : true = les valideurs de paiements (dirigeant, admin, responsable) doivent créer
  // une clé d'accès. Dans tous les cas, quiconque a une clé d'accès doit la présenter à chaque connexion.
  REQUIRE_PASSKEY: z
    .string()
    .default("false")
    .transform((v) => v === "true"),
  // Connecteur Gmail (OAuth 2, lecture seule). Vides = connecteur indisponible.
  GOOGLE_CLIENT_ID: z.string().optional().default(""),
  GOOGLE_CLIENT_SECRET: z.string().optional().default(""),
  // Clé de chiffrement des jetons de connecteurs (à défaut : dérivée de la clé de service).
  INTEGRATION_SECRET_KEY: z.string().optional().default(""),
  // Alertes hors messagerie par Twilio (les trois valeurs vides = aucun envoi).
  // Administration de la plateforme (/admin) : adresses autorisées, séparées par des virgules. Vide = personne.
  SUPER_ADMIN_EMAILS: z.string().optional().default(""),
  // Opérateur de téléphonie : twilio ou telnyx (SMS / WhatsApp, appels). Canal des alertes : ALERT_CHANNEL (à défaut TWILIO_CHANNEL).
  TELEPHONY_PROVIDER: z.enum(["twilio", "telnyx"]).default("twilio"),
  ALERT_CHANNEL: z.enum(["sms", "whatsapp", ""]).optional().default(""),
  TELNYX_API_KEY: z.string().optional().default(""),
  TELNYX_PUBLIC_KEY: z.string().optional().default(""),
  TELNYX_FROM: z.string().optional().default(""),
  TELNYX_VOICE_FROM: z.string().optional().default(""),
  TELNYX_MESSAGING_PROFILE_ID: z.string().optional().default(""),
  TELNYX_TEXML_APP_ID: z.string().optional().default(""),
  TWILIO_ACCOUNT_SID: z.string().optional().default(""),
  TWILIO_AUTH_TOKEN: z.string().optional().default(""),
  TWILIO_FROM: z.string().optional().default(""),
  TWILIO_CHANNEL: z.enum(["sms", "whatsapp"]).default("sms"),
  // Appels vocaux : numéro français (EEE) qui appelle et reçoit les appels ; à défaut TWILIO_FROM. Voix de lecture.
  TWILIO_VOICE_FROM: z.string().optional().default(""),
  TWILIO_VOICE: z.string().optional().default("Polly.Lea"),
  // Adresse publique de l'app (signature des messages WhatsApp reçus par Twilio), ex. https://sentinelle-weld.vercel.app
  PUBLIC_APP_URL: z.string().optional().default(""),
  // Conservation : le texte d'un mail est effacé après ce nombre de jours (0 = jamais effacé).
  EMAIL_BODY_RETENTION_DAYS: z.coerce.number().int().min(0).max(3650).default(90),
});

export const env = schema.parse(process.env);
