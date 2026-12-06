import { existsSync } from "node:fs";

// Base LOCALE uniquement : on refuse de tourner contre une base en ligne.
if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
if (url && !/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?/.test(url)) {
  throw new Error(`Tests refusés : NEXT_PUBLIC_SUPABASE_URL n'est pas une base locale (${url}).`);
}
process.env.AGENT_POOL = "true";
process.env.INVESTIGATION_STEP_DELAY_MS = "0";
process.env.ENABLE_RDAP = "false";
process.env.ANTHROPIC_API_KEY = "";
process.env.DEMO_MODE = "true";
