"use client";

import { useEffect, useRef, useState } from "react";
import { BellRing, Inbox, ListChecks, MessageSquareText, Scale } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = [
  { icon: Inbox, title: "Le mail arrive", text: "Votre messagerie, en lecture seule. Rien à installer pour l'équipe." },
  { icon: ListChecks, title: "Huit vérifications", text: "Domaine sosie, âge du domaine, authentification, IBAN, habitudes, réseau." },
  { icon: Scale, title: "Les règles jugent", text: "Un score fixe et explicable, au seuil que vous choisissez." },
  { icon: MessageSquareText, title: "L'agent explique", text: "En français, avec l'action à faire. Il ne décide jamais seul." },
  { icon: BellRing, title: "Les bonnes personnes", text: "Le gérant, la comptable ; un absent est remplacé." },
];

/** Le trajet d'une vérification : les étapes s'allument une à une quand la section apparaît. */
export function HowItWorks() {
  const ref = useRef<HTMLOListElement>(null);
  const [lit, setLit] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      timer = setInterval(() => setLit((n) => { if (n >= STEPS.length) { clearInterval(timer); return n; } return n + 1; }), 200);
    }, { threshold: 0.3 });
    io.observe(el);
    return () => { io.disconnect(); clearInterval(timer); };
  }, []);
  return (
    <ol ref={ref} className="relative grid gap-4 md:grid-cols-5">
      <span aria-hidden className="absolute left-0 right-0 top-6 hidden h-px bg-slate-200 md:block" />
      <span aria-hidden className="absolute left-0 top-6 hidden h-px bg-brand-600 transition-all duration-700 md:block" style={{ width: `${(Math.max(0, lit - 1) / (STEPS.length - 1)) * 100}%` }} />
      {STEPS.map((s, i) => (
        <li key={s.title} className="relative">
          <span className={cn("relative z-10 flex h-12 w-12 items-center justify-center rounded-xl border transition-all duration-300", i < lit ? "border-brand-600 bg-brand-700 text-white" : "border-slate-200 bg-white text-slate-400")}>
            <s.icon className="h-5 w-5" />
          </span>
          <p className="mt-4 font-semibold text-slate-900">{s.title}</p>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">{s.text}</p>
        </li>
      ))}
    </ol>
  );
}
