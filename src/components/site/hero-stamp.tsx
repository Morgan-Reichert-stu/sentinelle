"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/** Héros : un faux mail incliné, puis le verdict de Sentinelle qui le « tamponne ». En boucle. */
export function HeroStamp() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const t1 = setTimeout(() => setOn(true), 900);
    const t = setInterval(() => { setOn(false); setTimeout(() => setOn(true), 900); }, 5200);
    return () => { clearTimeout(t1); clearInterval(t); };
  }, []);
  return (
    <div className="relative mx-auto h-[360px] w-full max-w-md" aria-label="Un faux mail de changement de RIB, marqué « Ne payez pas » par Sentinelle">
      {/* Mail en arrière-plan (un mail légitime, vérifié) */}
      <div className="absolute left-6 top-2 w-[78%] rotate-[5deg] rounded-xl bg-white/90 p-4 shadow-xl">
        <div className="flex items-center justify-between">
          <span className="h-2.5 w-28 rounded bg-slate-200" />
          <span className="rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">Vérifié</span>
        </div>
        <span className="mt-3 block h-2 w-40 rounded bg-slate-100" />
        <span className="mt-2 block h-2 w-32 rounded bg-slate-100" />
      </div>
      {/* Le faux mail */}
      <div className="absolute bottom-6 right-0 w-[88%] -rotate-[3deg] rounded-xl bg-white p-5 shadow-2xl">
        <p className="text-xs text-slate-500">compta@trr-transport.fr</p>
        <p className="mt-1 font-semibold text-slate-900">Changement de coordonnées bancaires</p>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          Merci de régler nos factures sur notre nouveau compte <span className="rounded bg-slate-100 px-1 font-mono text-[12px]">LT11 7300 0012 3456</span> avant vendredi.
        </p>
        <div className="mt-4 flex gap-2">
          <span className="h-7 w-20 rounded-md bg-slate-100" />
          <span className="h-7 w-16 rounded-md bg-slate-100" />
        </div>
        {/* Le tampon */}
        <div
          className={cn(
            "absolute -right-3 -top-5 rotate-[8deg] rounded-lg border-2 border-red-600 bg-white px-4 py-2 text-center shadow-lg transition-all duration-300 ease-out",
            on ? "scale-100 opacity-100" : "scale-[1.8] opacity-0",
          )}
        >
          <p className="text-sm font-bold uppercase tracking-wide text-red-700">Ne payez pas</p>
          <p className="text-[11px] text-red-700/80">Sentinelle · domaine sosie, IBAN étranger</p>
        </div>
      </div>
    </div>
  );
}
