"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, BadgeCheck, Phone } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Le héros du site : un vrai mail de fraude, puis Sentinelle qui s'affiche dessus.
 * Boucle : mail seul → bandeau → verdict → rappel au bon numéro.
 */
export function MailVerdictDemo() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setStep((s) => (s + 1) % 5), 1900);
    return () => clearInterval(t);
  }, []);
  const on = step >= 1;
  return (
    <div className="relative mx-auto w-full max-w-lg pb-20" aria-label="Exemple : un faux changement de RIB détecté dans la messagerie">
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_24px_60px_-20px_rgba(13,37,86,0.35)]">
        <div className="flex items-center gap-1.5 border-b border-slate-100 bg-slate-50 px-4 py-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
          <span className="ml-3 text-xs text-slate-500">Messagerie · Boîte de réception</span>
        </div>
        <div className="space-y-3 p-5">
          <div className={cn("grid transition-all duration-500", on ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}>
            <div className="overflow-hidden">
              <p className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span><b className="font-semibold">Sentinelle :</b> ce message présente des signes de fraude.</span>
              </p>
            </div>
          </div>
          <div>
            <p className="text-[15px] font-semibold text-slate-900">Changement de coordonnées bancaires</p>
            <p className="text-sm text-slate-500">
              Élodie Faure <span className={cn("rounded px-1 transition-colors duration-500", step >= 2 && "bg-red-100 text-red-800")}>&lt;compta@trr-transport.fr&gt;</span>
            </p>
          </div>
          <p className="text-sm leading-relaxed text-slate-700">
            Suite à un changement de banque, merci de régler nos factures sur notre nouveau compte :{" "}
            <span className={cn("rounded px-1 font-mono text-[13px] transition-colors duration-500", step >= 2 && "bg-red-100 text-red-800")}>LT11 7300 0012 3456</span>{" "}
            avant vendredi.
          </p>
        </div>
      </div>

      {/* Le verdict qui se pose à côté */}
      <div
        className={cn(
          "absolute -bottom-24 right-3 w-64 rounded-xl border border-slate-200 bg-white p-4 shadow-[0_20px_50px_-15px_rgba(13,37,86,0.4)] transition-all duration-500 sm:-right-10",
          step >= 2 ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0",
        )}
      >
        <p className="text-sm font-semibold text-red-800">Ne payez pas</p>
        <ul className="mt-1.5 space-y-1 text-xs text-slate-600">
          <li>Domaine sosie : il manque un « s »</li>
          <li>Domaine créé il y a 6 jours</li>
          <li>IBAN lituanien, fournisseur lyonnais</li>
        </ul>
        <p className={cn("mt-3 flex items-center gap-1.5 rounded-md bg-brand-700 px-2.5 py-1.5 text-xs font-medium text-white transition-opacity duration-500", step >= 3 ? "opacity-100" : "opacity-0")}>
          <Phone className="h-3.5 w-3.5" /> Appeler Élodie au numéro connu
        </p>
        <p className={cn("mt-2 flex items-center gap-1.5 text-xs text-emerald-700 transition-opacity duration-500", step >= 4 ? "opacity-100" : "opacity-0")}>
          <BadgeCheck className="h-3.5 w-3.5" /> TRR confirme : « Ce n&apos;est pas nous »
        </p>
      </div>
    </div>
  );
}
