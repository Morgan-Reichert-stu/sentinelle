"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Sparkles } from "lucide-react";
import { StepList } from "./risk";

type Live = {
  id: string;
  status: "running" | "completed" | "failed";
  ai_model: string | null;
  investigation_steps: { id: number; label: string; outcome: string; tool: string | null }[];
};

const TOOL_LABELS: Record<string, string> = {
  check_sender: "Vérification de l'expéditeur",
  check_domain: "Âge et historique du domaine",
  analyze_message: "Lecture du message",
  check_calendar: "Cohérence avec l'agenda",
  check_iban: "Contrôle des coordonnées bancaires",
  compare_profile: "Comparaison avec les habitudes",
  check_reputation: "Réputation partagée",
  check_network: "Vérification auprès du Réseau Sentinelle",
};

/**
 * Affiche une enquête EN COURS : les vérifications apparaissent une à une.
 * À la fin, la page est rafraîchie pour afficher le verdict complet.
 */
export function LiveInvestigation({ entityType, entityId }: { entityType: string; entityId: string }) {
  const router = useRouter();
  const [inv, setInv] = useState<Live | null>(null);
  const [waited, setWaited] = useState(0);

  useEffect(() => {
    let stop = false;
    const tick = async () => {
      if (stop) return;
      const res = await fetch(`/api/investigations?entityType=${entityType}&entityId=${entityId}`, { cache: "no-store" });
      if (res.ok) {
        const { investigation } = (await res.json()) as { investigation: Live | null };
        setInv(investigation);
        if (investigation && investigation.status !== "running") {
          router.refresh();
          return;
        }
      }
      setWaited((w) => w + 1);
      if (!stop) setTimeout(tick, 700);
    };
    tick();
    return () => {
      stop = true;
    };
  }, [entityType, entityId, router]);

  if (!inv && waited > 40) return null;
  const steps = inv?.investigation_steps ?? [];
  const current = steps.at(-1)?.tool;

  return (
    <div className="rounded-2xl border border-brand-200 bg-brand-50/60 p-5">
      <div className="flex items-center gap-3">
        <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-white text-brand-600">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
        <div className="flex-1">
          <p className="flex items-center gap-2 font-semibold text-brand-900">
            Sentinelle analyse {entityType === "payment" ? "ce virement" : entityType === "bank_account" ? "ce nouvel IBAN" : "ce message"}… <Sparkles className="h-4 w-4" />
          </p>
          <p className="text-xs text-brand-700">
            {current ? TOOL_LABELS[current] ?? "Vérification" : "Démarrage de l'enquête"} · {steps.length} vérification{steps.length > 1 ? "s" : ""}
          </p>
        </div>
      </div>
      {steps.length > 0 && (
        <div className="mt-4 rounded-xl bg-white/80 p-4 [&_li]:animate-[fadein_.35s_ease-out]">
          <StepList steps={steps} />
        </div>
      )}
    </div>
  );
}
