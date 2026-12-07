"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { usePrefersReducedMotion } from "@/components/site/reveal";
import { cn } from "@/lib/utils";

/** Étapes : 0 rien, 1 « 4 » tapé, 2 « 42 » tapé, 3 validé (état final). */
const DONE = 3;

/**
 * Ordinateur + téléphone : l'alerte sur l'ordinateur (vraie capture de l'app), la validation par
 * code à 2 chiffres sur le téléphone (reproduit l'écran /valider). Le code se tape une seule fois,
 * à l'arrivée à l'écran, puis reste sur « Validé ». Avec « réduire les animations » : état final d'emblée.
 */
export function Devices() {
  const ref = useRef<HTMLDivElement>(null);
  const [typed, setTyped] = useState(0);
  const reduced = usePrefersReducedMotion();
  useEffect(() => {
    const el = ref.current;
    if (!el || reduced) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      timer = setInterval(() => setTyped((n) => { if (n >= DONE) { clearInterval(timer); return n; } return n + 1; }), 550);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => { io.disconnect(); clearInterval(timer); };
  }, [reduced]);
  const step = reduced ? DONE : typed;
  const digits = ["4", "2"].map((d, i) => (step > i ? d : ""));
  const ok = step >= DONE;
  return (
    <div ref={ref} className="relative mx-auto w-full max-w-4xl pb-10">
      {/* Ordinateur */}
      <div className="relative mx-auto w-[88%]">
        <div className="rounded-t-xl border-[10px] border-b-0 border-slate-800 bg-slate-800">
          <div className="relative aspect-[16/10] overflow-hidden rounded-t-sm bg-white">
            <Image src="/visite/captures/certification.jpg" alt="La certification de l'entreprise dans la console Sentinelle" fill sizes="(min-width: 1024px) 800px, 90vw" className="object-cover object-top" />
          </div>
        </div>
        <div className="mx-[-6%] h-3 rounded-b-xl bg-slate-300" />
        <div className="mx-auto h-1.5 w-1/4 rounded-b-lg bg-slate-400" />
      </div>
      {/* Téléphone : proportions réelles (≈ 9:19,5), île, barre d'état, en-tête de l'appli, barre d'accueil */}
      <div role="img" aria-label="Sur le téléphone : publier un nouveau RIB ? Code 42 saisi, validé" className="absolute -bottom-6 right-0 w-[28%] min-w-[150px] max-w-[200px] sm:right-[3%]">
        <div aria-hidden className="relative aspect-[9/19.5] rounded-[2.2rem] bg-slate-900 p-[6px] shadow-2xl ring-1 ring-slate-700">
          <div className="relative flex h-full flex-col overflow-hidden rounded-[1.8rem] bg-white">
            <div className="absolute left-1/2 top-2 h-[16px] w-[26%] -translate-x-1/2 rounded-full bg-slate-900" />
            <div className="flex items-center justify-between px-[11%] pt-[7px] text-[9px] font-semibold text-slate-900">
              <span>9:41</span>
              <span className="flex items-center gap-[3px]"><span className="h-[5px] w-2 rounded-[1px] bg-slate-900" /><span className="h-[7px] w-3 rounded-[2px] border border-slate-900" /></span>
            </div>
            <div className="mt-5 flex items-center gap-1.5 border-b border-slate-100 px-3.5 pb-2">
              <Image src="/brand/sentinelle-mark.svg" alt="" width={14} height={16} className="h-4 w-auto" />
              <span className="text-[11px] font-semibold text-slate-900">Sentinelle</span>
            </div>
            <div className="flex flex-1 flex-col items-center px-3.5 pt-5 text-center">
              <ShieldCheck aria-hidden className="h-7 w-7 text-brand-700" />
              <p className="mt-3 text-[11px] font-semibold leading-tight text-slate-900">Publier un nouveau RIB ?</p>
              <p className="mt-1.5 text-[10px] leading-snug text-slate-500">Tapez le code affiché sur l&apos;ordinateur</p>
              <div className="mt-4 flex justify-center gap-2">
                {digits.map((d, i) => (
                  <span key={i} className={cn("flex h-9 w-9 items-center justify-center rounded-lg border text-lg font-semibold tabular-nums transition-colors motion-reduce:transition-none", d ? "border-brand-600 text-slate-900" : "border-slate-300")}>{d}</span>
                ))}
              </div>
              <p className={cn("mt-4 w-full rounded-lg py-1.5 text-[11px] font-semibold bg-emerald-50 text-emerald-700 transition-opacity duration-300 motion-reduce:transition-none", ok ? "opacity-100" : "opacity-0")}>Validé</p>
              <p className="mt-auto pb-2 text-[10px] font-medium text-red-700">Ce n&apos;est pas moi</p>
            </div>
            <div className="mx-auto mb-1.5 h-1 w-1/3 rounded-full bg-slate-900" />
          </div>
        </div>
      </div>
    </div>
  );
}
