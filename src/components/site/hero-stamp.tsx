"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/** Héros : deux vrais mails ; le faux RIB reçoit le tampon « Ne payez pas » de Sentinelle. */
export function HeroStamp() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setOn(true), 450);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="relative mx-auto h-[340px] w-full max-w-md" aria-label="Un faux mail de changement de RIB, marqué « Ne payez pas » par Sentinelle">
      {/* Un mail légitime, vérifié */}
      <div className="absolute left-4 top-4 w-[82%] rotate-[3deg] rounded-xl bg-white p-4 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-slate-500">Nadia Benali · CloudNet</p>
            <p className="mt-0.5 truncate text-sm font-semibold text-slate-900">Votre facture de décembre est disponible</p>
          </div>
          <span className="shrink-0 rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">Vérifié</span>
        </div>
      </div>
      {/* Le faux mail */}
      <div className="absolute bottom-4 right-0 w-[90%] -rotate-[2deg] rounded-xl bg-white p-5 shadow-2xl">
        <p className="text-xs text-slate-500">compta@trr-transport.fr</p>
        <p className="mt-1 font-semibold text-slate-900">Changement de coordonnées bancaires</p>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          Merci de régler nos factures sur notre nouveau compte <span className="rounded bg-slate-100 px-1 font-mono text-[12px]">LT11 7300 0012 3456</span> avant vendredi.
        </p>
        <p className="mt-3 text-sm text-slate-600">Élodie Faure, Transports Rapides du Rhône</p>
        {/* Le tampon */}
        <div
          className={cn(
            "absolute -right-3 -top-6 rotate-[6deg] rounded-lg border-2 border-red-600 bg-white px-4 py-2 shadow-lg transition-[transform,opacity] duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)]",
            on ? "scale-100 opacity-100" : "scale-150 opacity-0",
          )}
        >
          <p className="text-sm font-bold text-red-700">Ne payez pas</p>
          <p className="text-[11px] text-red-700/80">Domaine sosie, IBAN étranger</p>
        </div>
      </div>
    </div>
  );
}
