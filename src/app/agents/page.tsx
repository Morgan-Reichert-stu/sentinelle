import type { Metadata } from "next";
import { demoOrganization } from "@/core/pool/live";
import { env } from "@/lib/env";
import { AgentsLive } from "./agents-live";

export const metadata: Metadata = { title: "Les agents en direct" };
export const dynamic = "force-dynamic";

/**
 * PAGE PUBLIQUE (sans connexion) — le pool d'agents analyse en direct, en 3D, une attaque
 * lancée sur l'entreprise FICTIVE de démonstration. Disponible seulement en DEMO_MODE
 * avec AGENT_POOL ; aucune donnée sensible affichée (voir src/core/pool/live.ts).
 */
export default async function AgentsPage() {
  const ready = env.DEMO_MODE && env.AGENT_POOL;
  const org = ready ? await demoOrganization() : null;
  if (!ready || !org) {
    return (
      <main className="grid min-h-dvh place-items-center bg-[#060a14] p-6 text-center text-slate-200">
        <div className="max-w-md space-y-2">
          <h1 className="text-xl font-semibold">Démonstration indisponible</h1>
          <p className="text-sm text-slate-400">
            {ready ? "Données de démonstration absentes : lancez pnpm seed." : "Cette page n'est active qu'en démonstration (DEMO_MODE=true et AGENT_POOL=true)."}
          </p>
        </div>
      </main>
    );
  }
  return <AgentsLive companyName={org.name} />;
}
