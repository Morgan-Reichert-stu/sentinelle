/**
 * Mise à jour manuelle de la liste noire de réseaux (la tâche planifiée /api/cron/shield-blocklist le fait chaque jour).
 *   node --env-file=.env.local --experimental-strip-types scripts/shield-blocklist.ts [--sources tor,vpn]
 */
import { createClient } from "@supabase/supabase-js";
import { refreshBlocklist } from "../src/core/security/blocklist.ts";

const arg = process.argv.indexOf("--sources");
const sources = arg > 0 ? process.argv[arg + 1].split(",") : undefined;
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
const report = await refreshBlocklist(db, sources);
for (const [name, result] of Object.entries(report)) console.log(`${name} : ${result}`);
