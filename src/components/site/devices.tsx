"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Ordinateur + téléphone : l'alerte sur l'ordinateur (vraie capture de l'app), la validation par
 * code à 2 chiffres sur le téléphone (reproduit l'écran /valider). Le code se tape en boucle.
 */
export function Devices() {
  const [typed, setTyped] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTyped((n) => (n >= 5 ? 0 : n + 1)), 550);
    return () => clearInterval(t);
  }, []);
  const digits = ["4", "2"].map((d, i) => (typed > i ? d : ""));
  const ok = typed >= 3;
  return (
    <div className="relative mx-auto max-w-4xl pb-10">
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
      {/* Téléphone */}
      <div className="absolute -bottom-2 right-0 w-[30%] max-w-[210px] rounded-[26px] border-[7px] border-slate-800 bg-white shadow-2xl sm:right-[2%]">
        <div className="mx-auto mt-1.5 h-1.5 w-12 rounded-full bg-slate-800" />
        <div className="px-3 pb-5 pt-4 text-center">
          <ShieldCheck className="mx-auto h-6 w-6 text-brand-700" />
          <p className="mt-2 text-[11px] font-semibold leading-tight text-slate-900 sm:text-xs">Publier un nouveau RIB ?</p>
          <p className="mt-1 text-[10px] leading-tight text-slate-500 sm:text-[11px]">Tapez le code affiché sur l&apos;ordinateur</p>
          <div className="mt-3 flex justify-center gap-1.5">
            {digits.map((d, i) => (
              <span key={i} className={cn("flex h-9 w-8 items-center justify-center rounded-md border text-lg font-semibold tabular-nums transition-colors", d ? "border-brand-600 text-slate-900" : "border-slate-300")}>{d}</span>
            ))}
          </div>
          <p className={cn("mt-3 rounded-md py-1 text-[10px] font-semibold transition-all duration-300 sm:text-[11px]", ok ? "bg-emerald-50 text-emerald-700 opacity-100" : "opacity-0")}>Validé</p>
        </div>
      </div>
    </div>
  );
}
