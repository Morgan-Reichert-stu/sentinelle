import type { Metadata } from "next";
import { BackgroundSamples } from "./samples";

export const metadata: Metadata = { title: "Fonds du site : comparaison", robots: { index: false } };

/** Page de travail : fonds animés de plusieurs bibliothèques React, sur le bleu nuit de Sentinelle, pour choisir. */
export default function FondsPage() {
  return (
    <main className="mx-auto max-w-6xl px-6 py-12">
      <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Boutons et fonds possibles pour le site</h1>
      <p className="mt-2 text-slate-600">Chaque aperçu est le vrai composant, en direct, sur le bleu nuit de Sentinelle. Bibliothèques : Magic UI, Aceternity UI, React Bits.</p>
      <BackgroundSamples />
    </main>
  );
}
