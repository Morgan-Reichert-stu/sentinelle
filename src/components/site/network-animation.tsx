"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Le réseau en boucle : Nova demande à TRR, TRR dément, la fraude est confirmée,
 * les autres clients de TRR sont protégés.
 */
export function NetworkAnimation() {
  const ref = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    const io = new IntersectionObserver(([e]) => {
      clearInterval(timer);
      if (e.isIntersecting) timer = setInterval(() => setStep((s) => (s + 1) % 5), 1600);
    }, { threshold: 0.3 });
    if (ref.current) io.observe(ref.current);
    return () => { io.disconnect(); clearInterval(timer); };
  }, []);
  const node = "absolute rounded-lg border bg-white px-3 py-2 text-center text-sm shadow-sm transition-all duration-500";
  return (
    <div ref={ref} className="relative h-72 w-full overflow-hidden rounded-xl border border-slate-200 bg-white" aria-label="Animation : Nova demande à TRR, TRR dément, les autres clients sont protégés">
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 400 240" preserveAspectRatio="none" aria-hidden>
        <line x1="80" y1="60" x2="320" y2="60" className={cn("transition-all duration-500", step >= 1 ? "stroke-brand-600" : "stroke-slate-200")} strokeWidth="1.5" strokeDasharray={step >= 1 ? "0" : "4 4"} />
        {[110, 200, 290].map((x) => <line key={x} x1="320" y1="60" x2={x} y2="195" className={cn("transition-all duration-500", step >= 3 ? "stroke-emerald-500" : "stroke-slate-200")} strokeWidth="1.5" />)}
      </svg>
      <div className={cn(node, "left-[6%] top-[14%] w-[30%]", step >= 2 ? "border-emerald-500" : "border-slate-200")}>
        <b className="block font-semibold text-slate-900">Nova Services</b><span className="text-xs text-slate-500">a reçu le faux mail</span>
      </div>
      <div className={cn(node, "right-[6%] top-[14%] w-[30%]", step >= 2 ? "border-red-500" : "border-slate-200")}>
        <b className="block font-semibold text-slate-900">TRR</b><span className="text-xs text-slate-500">le vrai transporteur</span>
      </div>
      <p className={cn("absolute left-1/2 top-[6%] -translate-x-1/2 rounded-md bg-slate-900 px-2.5 py-1 text-xs text-white transition-all duration-500", step >= 1 && step < 2 ? "opacity-100" : "opacity-0")}>« Avez-vous changé d&apos;IBAN ? »</p>
      <p className={cn("absolute left-1/2 top-[34%] -translate-x-1/2 rounded-md bg-red-600 px-2.5 py-1 text-xs font-medium text-white transition-all duration-500", step >= 2 ? "scale-100 opacity-100" : "scale-90 opacity-0")}>« Ce n&apos;est pas nous »</p>
      {["Imprimerie", "Clinique", "Hôtel"].map((n, i) => (
        <div key={n} className={cn(node, "bottom-[8%] w-[24%]", step >= 3 ? "border-emerald-500" : "border-slate-200")} style={{ left: `${[14, 38, 62][i]}%` }}>
          <span className="text-xs text-slate-700">{n}</span>
          <span className={cn("block text-[11px] font-medium text-emerald-700 transition-opacity duration-500", step >= 3 ? "opacity-100" : "opacity-0")}>protégé</span>
        </div>
      ))}
    </div>
  );
}
