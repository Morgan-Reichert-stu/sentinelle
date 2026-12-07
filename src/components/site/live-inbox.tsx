"use client";

import { useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/components/site/reveal";
import { cn } from "@/lib/utils";

/**
 * Les SITUATIONS que Sentinelle reconnaît (types de mails), sans aucun nom, adresse ni chiffre fictif :
 * règle de l'équipe, pas de données de démonstration sur le site public.
 */
const MAILS = [
  { from: "Un fournisseur certifié", subject: "Facture habituelle, IBAN identique à celui qu'il a certifié", verdict: "ok" },
  { from: "Votre expert-comptable", subject: "Pièces à transmettre, depuis son domaine vérifié", verdict: "ok" },
  { from: "Un domaine qui imite celui d'un fournisseur", subject: "Changement de coordonnées bancaires, urgent", verdict: "danger", why: "Domaine sosie récent et IBAN jamais vu" },
  { from: "Une adresse extérieure au nom du dirigeant", subject: "Virement confidentiel à faire aujourd'hui", verdict: "danger", why: "Le dirigeant est absent et n'écrit jamais d'ici" },
  { from: "Un client du réseau", subject: "Demande de confirmation de votre RIB", verdict: "ok" },
] as const;

/**
 * Boîte de réception vivante : les mails arrivent un à un et reçoivent leur verdict.
 * C'est LE seul moment animé de la page d'accueil (règle : une animation par page).
 * Avec « réduire les animations » : tout est affiché d'emblée.
 */
export function LiveInbox() {
  const ref = useRef<HTMLDivElement>(null);
  const [count, setCount] = useState(0);
  const reduced = usePrefersReducedMotion();
  const n = reduced ? MAILS.length * 2 : count;
  useEffect(() => {
    if (reduced) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    const io = new IntersectionObserver(([e]) => {
      clearInterval(timer);
      if (!e.isIntersecting) return;
      io.disconnect();
      timer = setInterval(() => setCount((k) => { if (k >= MAILS.length * 2) { clearInterval(timer); return k; } return k + 1; }), 260);
    }, { threshold: 0.3 });
    if (ref.current) io.observe(ref.current);
    return () => { io.disconnect(); clearInterval(timer); };
  }, [reduced]);
  // n pair : un mail arrive ; n impair : il reçoit son verdict
  return (
    <div ref={ref} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_24px_60px_-28px_rgba(13,37,86,0.35)]">
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
        <span className="text-sm font-semibold text-slate-900">Mails analysés</span>
        <span className="text-xs text-slate-600">Ce que Sentinelle reconnaît</span>
      </div>
      <ul>
        {MAILS.map((m, i) => {
          const arrived = n >= i * 2;
          const judged = n >= i * 2 + 1;
          return (
            <li
              key={m.subject}
              className={cn(
                "flex items-center gap-4 border-b border-slate-100 px-5 py-3.5 transition-[opacity,transform,background-color] duration-500 last:border-b-0 motion-reduce:transition-none",
                arrived ? "translate-x-0 opacity-100" : "-translate-x-4 opacity-0",
                judged && m.verdict === "danger" && "bg-red-50/60",
              )}
            >
              <div className="min-w-0 flex-1">
                <p className="text-xs text-slate-600 sm:truncate">{m.from}</p>
                <p className="text-sm font-medium text-slate-900 sm:truncate">{m.subject}</p>
                {"why" in m && (
                  <p className={cn("mt-0.5 text-xs font-medium text-red-700 transition-opacity duration-300 motion-reduce:transition-none", judged ? "opacity-100" : "opacity-0")}>{m.why}</p>
                )}
              </div>
              <span
                className={cn(
                  "shrink-0 rounded-md px-2 py-1 text-xs font-semibold transition-[opacity,transform] duration-300 motion-reduce:transition-none",
                  judged ? "scale-100 opacity-100" : "scale-75 opacity-0",
                  m.verdict === "ok" ? "bg-verified-bg text-verified" : "bg-alert text-white",
                )}
              >
                {m.verdict === "ok" ? "Vérifié" : "Ne payez pas"}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
