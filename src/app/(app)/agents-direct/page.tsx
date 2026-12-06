import type { Metadata } from "next";
import { AgentActivity } from "@/components/agents/agent-activity";
import { getSession } from "@/core/auth/session";

export const metadata: Metadata = { title: "Agents en direct" };
export const dynamic = "force-dynamic";

/**
 * AGENTS EN DIRECT — ce que font les agents de SON entreprise, en ce moment : le parcours animé,
 * leurs notifications et leur travail. Tout tient à l'écran, sans défilement.
 */
export default async function AgentsDirect() {
  await getSession();
  return <AgentActivity />;
}
