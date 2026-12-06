/**
 * Versionne les prompts des agents en base (table agent_prompts) : pnpm agents:prompts
 * Une nouvelle version n'est créée que si le texte a changé ; la dernière devient « courante ».
 */
import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { agentPrompt, ROLES, type AgentCode } from "../src/ai/prompts/index.ts";

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
for (const code of Object.keys(ROLES) as AgentCode[]) {
  const body = agentPrompt(code);
  const hash = createHash("sha256").update(body).digest("hex");
  const { data: rows, error } = await db.from("agent_prompts").select("version, body_hash, is_current").eq("agent_code", code).order("version", { ascending: false });
  if (error) throw new Error(`${code} : ${error.message}`);
  if (rows?.[0]?.body_hash === hash) { console.log(`= ${code} v${rows[0].version} (inchangé)`); continue; }
  const version = (rows?.[0]?.version ?? 0) + 1;
  await db.from("agent_prompts").update({ is_current: false }).eq("agent_code", code);
  const ins = await db.from("agent_prompts").insert({ agent_code: code, version, body, body_hash: hash, is_current: true });
  if (ins.error) throw new Error(`${code} : ${ins.error.message}`);
  console.log(`+ ${code} v${version}`);
}
