"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

type Peer = { memberId: string; name: string; role: string; page: string; at: number };

const PAGE_LABELS: [string, string][] = [
  ["/a-traiter", "À traiter"], ["/partenaires", "Partenaires"], ["/protection", "Protection"], ["/reseau", "Mon entreprise"],
  ["/settings", "Réglages"], ["/portefeuille", "Portefeuille"], ["/annuaire", "Annuaire"], ["/demo", "le bureau simulé"], ["/rules", "Règles"],
];
const pageLabel = (p: string) => PAGE_LABELS.find(([k]) => p.startsWith(k))?.[1] ?? "l'accueil";
const initials = (n: string) => n.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
const TONES = ["bg-brand-100 text-brand-800", "bg-slate-100 text-slate-800", "bg-orange-100 text-orange-800", "bg-slate-100 text-slate-800", "bg-sky-100 text-sky-800"];
const tone = (id: string) => TONES[[...id].reduce((s, c) => s + c.charCodeAt(0), 0) % TONES.length];

/**
 * PRÉSENCE EN TEMPS RÉEL — les collègues de la même entreprise connectés en ce moment
 * (canal Supabase Realtime propre à l'entreprise). Rien n'est stocké : la présence
 * disparaît quand l'onglet se ferme. Canal PRIVÉ : seuls les membres actifs de l'entreprise peuvent
 * le rejoindre et y annoncer leur présence (politiques sur realtime.messages, migration 0027).
 */
export function Presence({ organizationId, memberId, name, role }: { organizationId: string; memberId: string; name: string; role: string }) {
  const pathname = usePathname();
  const [peers, setPeers] = useState<Peer[]>([]);
  const [channel, setChannel] = useState<ReturnType<ReturnType<typeof createClient>["channel"]> | null>(null);

  useEffect(() => {
    const supabase = createClient();
    const ch = supabase.channel(`presence:org:${organizationId}`, { config: { private: true, presence: { key: memberId } } });
    ch.on("presence", { event: "sync" }, () => {
      const state = ch.presenceState<Peer>();
      const others = Object.entries(state)
        .filter(([key]) => key !== memberId)
        .map(([, metas]) => metas.reduce((a, b) => (b.at > a.at ? b : a)));
      setPeers(others);
    });
    ch.subscribe((status) => {
      if (status === "SUBSCRIBED") setChannel(ch);
    });
    return () => {
      setChannel(null);
      supabase.removeChannel(ch);
    };
  }, [organizationId, memberId]);

  // Annonce la page en cours à chaque navigation
  useEffect(() => {
    channel?.track({ memberId, name, role, page: pathname, at: Date.now() });
  }, [channel, pathname, memberId, name, role]);

  if (!peers.length) return null;
  const shown = peers.slice(0, 3);
  return (
    <div className="hidden items-center sm:flex" aria-label={`${peers.length} collègue${peers.length > 1 ? "s" : ""} connecté${peers.length > 1 ? "s" : ""}`}>
      {shown.map((p, i) => (
        <Tooltip key={p.memberId}>
          <TooltipTrigger
            className={cn("relative flex size-9 items-center justify-center rounded-full text-xs font-semibold ring-2 ring-white", tone(p.memberId), i > 0 && "-ml-2")}
          >
            {initials(p.name)}
            <span className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full bg-emerald-500 ring-2 ring-white" aria-hidden />
          </TooltipTrigger>
          <TooltipContent>
            {p.name} · {p.role} · en ligne, sur {pageLabel(p.page)}
          </TooltipContent>
        </Tooltip>
      ))}
      {peers.length > 3 && <span className="-ml-2 flex size-9 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600 ring-2 ring-white">+{peers.length - 3}</span>}
      <span className="mx-2 h-6 w-px bg-slate-200" aria-hidden />
    </div>
  );
}
