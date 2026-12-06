"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Le réseau en boucle : Nova demande à TRR, TRR dément, la fraude est confirmée,
 * les autres clients de TRR sont protégés.
 * Une seule grille en % pour les boîtes ET les traits : les traits arrivent exactement sur les boîtes.
 */
type Box = { x: number; y: number; w: number; h: number };
const NOVA: Box = { x: 4, y: 26, w: 30, h: 20 };
const TRR: Box = { x: 66, y: 26, w: 30, h: 20 };
const CLIENTS: (Box & { name: string })[] = [
  { name: "Imprimerie", x: 4, y: 72, w: 26, h: 18 },
  { name: "Clinique", x: 37, y: 72, w: 26, h: 18 },
  { name: "Hôtel", x: 70, y: 72, w: 26, h: 18 },
];
const pos = (b: Box) => ({ left: `${b.x}%`, top: `${b.y}%`, width: `${b.w}%`, height: `${b.h}%` });

export function NetworkAnimation() {
  const ref = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    const io = new IntersectionObserver(([e]) => {
      clearInterval(timer);
      if (e.isIntersecting) timer = setInterval(() => setStep((s) => (s + 1) % 5), 1100);
    }, { threshold: 0.3 });
    if (ref.current) io.observe(ref.current);
    return () => { io.disconnect(); clearInterval(timer); };
  }, []);
  const asked = step >= 1, denied = step >= 2, safe = step >= 3;
  const node = "absolute flex flex-col items-center justify-center rounded-lg border bg-white text-center transition-colors duration-300";
  return (
    <div ref={ref} className="relative h-80 w-full" aria-label="Animation : Nova demande à TRR, TRR dément, les autres clients sont protégés">
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
        <line x1={NOVA.x + NOVA.w} y1={NOVA.y + NOVA.h / 2} x2={TRR.x} y2={TRR.y + TRR.h / 2} vectorEffect="non-scaling-stroke" strokeWidth="2" strokeDasharray={asked ? "0" : "5 5"} className={cn("transition-colors duration-300", denied ? "stroke-red-500" : asked ? "stroke-brand-600" : "stroke-slate-300")} />
        {CLIENTS.map((c) => (
          <line key={c.name} x1={TRR.x + TRR.w / 2} y1={TRR.y + TRR.h} x2={c.x + c.w / 2} y2={c.y} vectorEffect="non-scaling-stroke" strokeWidth="2" className={cn("transition-colors duration-300", safe ? "stroke-emerald-500" : "stroke-slate-200")} />
        ))}
      </svg>

      {/* La question, puis la réponse, au-dessus du trait */}
      <p className={cn("absolute left-1/2 top-[8%] -translate-x-1/2 whitespace-nowrap rounded-md bg-slate-900 px-3 py-1.5 text-xs text-white transition-opacity duration-300", asked && !denied ? "opacity-100" : "opacity-0")}>
        « Avez-vous changé d&apos;IBAN ? »
      </p>
      <p className={cn("absolute left-1/2 top-[8%] -translate-x-1/2 whitespace-nowrap rounded-md bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition-all duration-300", denied ? "scale-100 opacity-100" : "scale-90 opacity-0")}>
        « Ce n&apos;est pas nous »
      </p>

      <div className={cn(node, denied ? "border-emerald-500" : "border-slate-200")} style={pos(NOVA)}>
        <b className="text-sm font-semibold text-slate-900">Nova Services</b>
        <span className="text-xs text-slate-500">a reçu le faux mail</span>
      </div>
      <div className={cn(node, denied ? "border-red-500" : "border-slate-200")} style={pos(TRR)}>
        <b className="text-sm font-semibold text-slate-900">TRR</b>
        <span className="text-xs text-slate-500">le vrai transporteur</span>
      </div>
      {CLIENTS.map((c) => (
        <div key={c.name} className={cn(node, safe ? "border-emerald-500" : "border-slate-200")} style={pos(c)}>
          <span className="text-sm text-slate-800">{c.name}</span>
          <span className={cn("text-xs font-medium text-emerald-700 transition-opacity duration-300", safe ? "opacity-100" : "opacity-0")}>protégé</span>
        </div>
      ))}
      <p className={cn("absolute bottom-0 left-0 right-0 text-center text-xs text-slate-500 transition-opacity duration-300", safe ? "opacity-100" : "opacity-0")}>
        Les autres clients de TRR sont prévenus avant de recevoir le faux mail.
      </p>
    </div>
  );
}
