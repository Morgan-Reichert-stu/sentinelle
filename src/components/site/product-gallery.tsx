"use client";

import { useState } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "mail", label: "Dans le mail", src: "/visite/captures/mail-faux-rib.jpg", caption: "Le verdict s'affiche dans la messagerie : bandeau, raisons, numéro de rappel." },
  { id: "alerte", label: "À traiter", src: "/visite/captures/alerte.jpg", caption: "Une seule boîte pour décider : ce qu'il faut faire, et demander au vrai partenaire." },
  { id: "accueil", label: "Accueil", src: "/visite/captures/accueil.jpg", caption: "Une phrase d'état, trois choses à faire. Pensé pour une équipe de moins de dix personnes." },
  { id: "assistant", label: "Assistant", src: "/visite/captures/assistant.jpg", caption: "On lui parle comme à un collègue : il vérifie un IBAN, explique, ouvre la bonne page." },
];

/** Vraies captures de l'application, dans un cadre de navigateur à onglets. */
export function ProductGallery() {
  const [tab, setTab] = useState(TABS[0].id);
  const current = TABS.find((t) => t.id === tab)!;
  return (
    <div>
      <div role="tablist" aria-label="Écrans de l'application" className="flex flex-wrap justify-center gap-1.5">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={cn("h-9 rounded-md px-3.5 text-sm font-medium transition-colors", tab === t.id ? "bg-brand-700 text-white" : "text-slate-600 hover:bg-slate-100")}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_30px_80px_-30px_rgba(13,37,86,0.35)]">
        <div className="flex items-center gap-1.5 border-b border-slate-100 bg-slate-50 px-4 py-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-slate-300" /><span className="h-2.5 w-2.5 rounded-full bg-slate-300" /><span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
          <span className="ml-3 truncate rounded bg-white px-3 py-0.5 text-xs text-slate-500">sentinelle · {current.label}</span>
        </div>
        <div className="relative aspect-[16/10]">
          {TABS.map((t) => (
            <Image key={t.id} src={t.src} alt={t.caption} fill sizes="(min-width: 1152px) 1100px, 100vw" className={cn("object-cover object-top transition-opacity duration-500", t.id === tab ? "opacity-100" : "opacity-0")} priority={t.id === "mail"} />
          ))}
        </div>
      </div>
      <p className="mt-4 text-center text-sm text-slate-600">{current.caption}</p>
    </div>
  );
}
