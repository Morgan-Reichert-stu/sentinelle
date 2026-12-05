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
});

export const env = schema.parse(process.env);
