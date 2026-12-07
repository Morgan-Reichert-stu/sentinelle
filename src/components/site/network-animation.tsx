"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, Send, ShieldCheck } from "lucide-react";
import { usePrefersReducedMotion } from "@/components/site/reveal";
import { cn } from "@/lib/utils";

/**
 * Le réseau en trois écrans, joués une fois à l'apparition :
 * 1. Nova demande à TRR (sur sa page certifiée) ; 2. Élodie, chez TRR, répond « Ce n'est pas nous » ;
 * 3. la fraude est confirmée et les autres clients de TRR sont protégés.
 * Avec « réduire les animations » : état final d'emblée.
 */
function Arrow({ visible }: { visible: boolean }) {
  return <ArrowRight aria-hidden className={cn("hidden h-5 w-5 shrink-0 self-center text-brand-600 transition-opacity duration-300 motion-reduce:transition-none lg:block", visible ? "opacity-100" : "opacity-0")} />;
}

const CLIENTS = ["Imprimerie Lumen", "Clinique des Lilas", "Hôtel Belle Rive"];

export function NetworkAnimation() {
  const ref = useRef<HTMLDivElement>(null);
  const [played, setStep] = useState(0);
  const reduced = usePrefersReducedMotion();
  const step = reduced ? 6 : played;
  useEffect(() => {
    if (reduced) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      timer = setInterval(() => setStep((s) => { if (s >= 6) { clearInterval(timer); return s; } return s + 1; }), 450);
    }, { threshold: 0.35 });
    if (ref.current) io.observe(ref.current);
    return () => { io.disconnect(); clearInterval(timer); };
  }, [reduced]);
  const card = "flex-1 rounded-xl border bg-white p-5 transition-[opacity,transform,border-color] duration-300 motion-reduce:transition-none";
  const shown = (n: number) => (step >= n ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0");
  return (
    <div ref={ref} className="flex flex-col gap-4 lg:flex-row lg:items-stretch">
      {/* 1. La question */}
      <div className={cn(card, "border-slate-200", shown(1))}>
        <p className="text-xs font-semibold text-brand-700">Chez Nova Services</p>
        <p className="mt-1 font-semibold text-slate-900">Un doute sur le nouvel IBAN</p>
        <p className="mt-2 text-sm text-slate-600">La question part vers la page certifiée de TRR.</p>
        <p className="mt-4 inline-flex items-center gap-2 rounded-md bg-brand-700 px-3 py-2 text-sm font-medium text-white">
          <Send aria-hidden className="h-4 w-4" /> Vérifier auprès de TRR
        </p>
      </div>
      <Arrow visible={step >= 2} />
      {/* 2. La réponse */}
      <div className={cn(card, step >= 4 ? "border-red-300" : "border-slate-200", shown(2))}>
        <p className="text-xs font-semibold text-brand-700">Chez TRR, Élodie Faure</p>
        <p className="mt-1 font-semibold text-slate-900">« Avez-vous changé d&apos;IBAN ? »</p>
        <div className="mt-4 grid grid-cols-2 gap-2 text-sm font-medium">
          <span className="rounded-md border border-slate-200 px-3 py-2 text-center text-slate-500">C&apos;est bien nous</span>
          <span className={cn("rounded-md border px-3 py-2 text-center transition-colors duration-300 motion-reduce:transition-none", step >= 3 ? "border-red-600 bg-red-600 text-white" : "border-red-200 text-red-700")}>
            Ce n&apos;est pas nous
          </span>
        </div>
        <p className={cn("mt-3 text-sm text-red-700 transition-opacity duration-300 motion-reduce:transition-none", step >= 4 ? "opacity-100" : "opacity-0")}>TRR est prévenue de l&apos;usurpation.</p>
      </div>
      <Arrow visible={step >= 5} />
      {/* 3. La protection de tous */}
      <div className={cn(card, step >= 6 ? "border-emerald-300" : "border-slate-200", shown(5))}>
        <p className="text-xs font-semibold text-brand-700">Dans tout le réseau</p>
        <p className="mt-1 font-semibold text-slate-900">Fraude confirmée</p>
        <p className="mt-2 text-sm text-slate-600">L&apos;IBAN rejoint la base de menaces.</p>
        <ul className="mt-3 space-y-1.5">
          {CLIENTS.map((c, i) => (
            <li key={c} className={cn("flex items-center gap-2 text-sm transition-opacity duration-300 motion-reduce:transition-none", step >= 6 ? "opacity-100" : "opacity-0")} style={reduced ? undefined : { transitionDelay: `${i * 120}ms` }}>
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-100 text-emerald-700"><Check aria-hidden className="h-3 w-3" /></span>
              <span className="text-slate-800">{c}</span>
              <span className="ml-auto flex items-center gap-1 text-xs text-emerald-700"><ShieldCheck aria-hidden className="h-3.5 w-3.5" /> protégé</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
