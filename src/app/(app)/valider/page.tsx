import type { Metadata } from "next";
import { Smartphone } from "lucide-react";
import { ValidateScreen } from "./validate-screen";

export const metadata: Metadata = { title: "Valider une action" };

/** Écran du téléphone : valider (ou refuser) une action sensible lancée sur l'ordinateur. */
export default function ValidatePage() {
  return (
    <div className="mx-auto flex min-h-full max-w-sm flex-col px-4 py-6 sm:py-10">
      <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight"><Smartphone className="h-6 w-6 text-brand-600" /> Valider une action</h1>
      <p className="mb-5 mt-1 text-sm text-slate-500">
        Les actions sensibles (nouveau RIB, clé d&apos;API…) se confirment ici en saisissant le code affiché sur votre ordinateur. Un fraudeur connecté à votre place ne peut pas le deviner.
      </p>
      <ValidateScreen />
    </div>
  );
}
