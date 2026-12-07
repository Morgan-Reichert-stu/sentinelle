"use client";

import { useEffect, useRef, useState } from "react";
import { BellRing, Inbox, ListChecks, MessageSquareText, Scale } from "lucide-react";
import { usePrefersReducedMotion } from "@/components/site/reveal";
import { cn } from "@/lib/utils";

/**
 * Le trajet d'une vérification, sur le vrai cas du faux RIB de TRR.
 * Chaque étape montre ce qui se passe réellement (exemple concret) ; elles s'allument une à une
 * (toutes d'emblée avec « réduire les animations »).
 * Les traits relient chaque étape à la suivante (rien ne dépasse après la dernière).
 */
const STEPS = [
  { icon: Inbox, title: "Le mail arrive", text: "Lu dans votre messagerie, en lecture seule.", example: <>compta@trr-transport.fr</> },
  { icon: ListChecks, title: "Huit vérifications", text: "Domaine, âge du domaine, authentification, IBAN, habitudes, réseau.", example: <>Domaine sosie, IBAN lituanien</> },
  { icon: Scale, title: "Les règles jugent", text: "Un score fixe, au seuil que vous choisissez.", example: <><b className="font-semibold text-red-700">86</b> sur 100, seuil 40</> },
  { icon: MessageSquareText, title: "L'agent explique", text: "En français, avec l'action à faire. Il ne décide jamais seul.", example: <>« Ne payez pas »</> },
  { icon: BellRing, title: "Les bonnes personnes", text: "Le gérant et la comptable ; un absent est remplacé.", example: <>Julien et Sophie prévenus</> },
];

export function HowItWorks({ dark = false }: { dark?: boolean }) {
  const ref = useRef<HTMLOListElement>(null);
  const [litCount, setLit] = useState(0);
  const reduced = usePrefersReducedMotion();
  const lit = reduced ? STEPS.length : litCount;
  useEffect(() => {
    const el = ref.current;
    if (!el || reduced) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      timer = setInterval(() => setLit((n) => { if (n >= STEPS.length) { clearInterval(timer); return n; } return n + 1; }), 220);
    }, { threshold: 0.3 });
    io.observe(el);
    return () => { io.disconnect(); clearInterval(timer); };
  }, [reduced]);
  return (
    <ol ref={ref} className="grid gap-10 md:grid-cols-5 md:gap-0">
      {STEPS.map((s, i) => {
        const on = i < lit;
        return (
          <li key={s.title} className="relative flex flex-col items-center px-3 text-center">
            {/* Trait vers l'étape suivante */}
            {i < STEPS.length - 1 && (
              <span aria-hidden className={cn("absolute left-[calc(50%+32px)] right-[calc(-50%+32px)] top-6 hidden h-0.5 md:block", dark ? "bg-white/15" : "bg-slate-200")}>
                <span className={cn("block h-full w-full origin-left transition-transform duration-300 ease-out motion-reduce:transition-none", dark ? "bg-brand-300" : "bg-brand-600", i + 1 < lit ? "scale-x-100" : "scale-x-0")} />
              </span>
            )}
            <div className="flex items-center justify-center gap-3">
              <span className={cn("relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 transition-colors duration-300 motion-reduce:transition-none", on ? (dark ? "border-white bg-white text-brand-900" : "border-brand-700 bg-brand-700 text-white") : dark ? "border-white/20 bg-white/5 text-white/40" : "border-slate-200 bg-white text-slate-400")}>
                <s.icon aria-hidden className="h-5 w-5" />
              </span>
              <span className={cn("text-xs font-semibold tabular-nums transition-colors md:hidden", on ? "text-brand-700" : "text-slate-400")}>0{i + 1}</span>
            </div>
            <p className={cn("mt-4 flex items-baseline justify-center gap-2 font-semibold", dark ? "text-white" : "text-slate-900")}>
              <span className={cn("hidden text-xs tabular-nums md:inline", dark ? "text-brand-300" : "text-brand-700")}>0{i + 1}</span> {s.title}
            </p>
            <p className={cn("mt-3 self-center rounded-md border bg-white px-2.5 py-1 text-xs text-slate-700 transition-[opacity,transform,border-color] duration-300 motion-reduce:transition-none", on ? "translate-y-0 border-slate-200 opacity-100" : "translate-y-1 border-transparent opacity-0")}>
              {s.example}
            </p>
          </li>
        );
      })}
    </ol>
  );
}
