import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { env } from "@/lib/env";
import { NavSamples } from "./samples";

export const metadata: Metadata = { title: "Barres de navigation : comparaison", robots: { index: false } };

/** Page de travail : 10 barres de navigation de bibliothèques React différentes, avec les liens de Sentinelle. */
export default function NavsPage() {
  // Page de travail : visible seulement sur l'instance de démonstration (jamais sur l'instance réelle)
  if (!env.DEMO_MODE) notFound();
  return (
    <main className="mx-auto max-w-6xl px-6 py-12">
      <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Barres de navigation possibles</h1>
      <p className="mt-2 text-slate-600">Le vrai composant de chaque bibliothèque (shadcn/ui, Aceternity UI, Magic UI, React Bits), avec les liens du site. Survolez, cliquez, faites défiler.</p>
      <NavSamples />
    </main>
  );
}
