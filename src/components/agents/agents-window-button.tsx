"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bot } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/components/ui";

const SEEN_KEY = "sentinelle.agents.seen";

/**
 * Bouton « Agents » de la barre du haut : ouvre la page « Agents en direct » de la console.
 * Pastille = notifications et propositions des agents depuis la dernière ouverture ; point vert = un agent travaille.
 */
export function AgentsWindowButton() {
  const [unseen, setUnseen] = useState(0);
  const [working, setWorking] = useState(false);
  const router = useRouter();

  useEffect(() => {
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      if (document.visibilityState === "visible") {
        try {
          const res = await fetch("/api/agent-activity", { cache: "no-store" });
          if (res.ok && !stop) {
            const data = (await res.json()) as { items: { at: string; kind: string }[]; agents: { running: boolean }[] };
            const seen = localStorage.getItem(SEEN_KEY) ?? "";
            if (!seen) localStorage.setItem(SEEN_KEY, new Date().toISOString());
            setUnseen(seen ? data.items.filter((i) => (i.kind === "notification" || i.kind === "proposal") && i.at > seen).length : 0);
            setWorking(data.agents.some((a) => a.running));
          }
        } catch {
          /* silencieux : simple indicateur */
        }
      }
      if (!stop) timer = setTimeout(tick, 6000);
    };
    void tick();
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, []);

  const open = () => {
    localStorage.setItem(SEEN_KEY, new Date().toISOString());
    setUnseen(0);
    router.push("/agents-direct");
  };

  return (
    <Tooltip>
      <TooltipTrigger onClick={open} data-agents-window aria-label={`Agents en direct${unseen ? `, ${unseen} nouveauté${unseen > 1 ? "s" : ""}` : ""}`} className="relative flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-foreground transition hover:bg-surface-2">
        <span className="relative">
          <Bot className="size-4" />
          {working && <span className="absolute -right-0.5 -top-0.5 size-2 animate-pulse rounded-full bg-emerald-500 ring-2 ring-background" />}
        </span>
        <span className="hidden md:inline">Agents</span>
        {unseen > 0 && <span className={cn("flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white tabular-nums")}>{unseen > 99 ? "99+" : unseen}</span>}
      </TooltipTrigger>
      <TooltipContent>Voir vos agents travailler en direct.</TooltipContent>
    </Tooltip>
  );
}
