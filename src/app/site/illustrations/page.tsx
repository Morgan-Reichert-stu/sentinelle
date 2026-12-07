import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { env } from "@/lib/env";
import type { ReactNode } from "react";
import { Bank, Bubble, Invoice, Laptop, Mail, Office, Person, Phone, Rib, Scene, Sentinelle, Shop, Verified } from "@/components/illustrations/kit";
import * as S from "@/components/illustrations/scenes";

export const metadata: Metadata = { title: "Kit d'illustration", robots: { index: false } };

/** Planche de style (page de travail, non indexée) : tous les éléments du kit et quatre scènes composées. */
function Tile({ label, children, w = 160, h = 150 }: { label: string; children: ReactNode; w?: number; h?: number }) {
  return (
    <figure className="rounded-2xl border border-slate-200 bg-white p-3">
      <Scene w={w} h={h} title={label} desc={label} className="h-auto w-full">{children}</Scene>
      <figcaption className="mt-2 text-center text-sm text-slate-700">{label}</figcaption>
    </figure>
  );
}

export default function IllustrationKitPage() {
  // Page de travail : visible seulement sur l'instance de démonstration (jamais sur l'instance réelle)
  if (!env.DEMO_MODE) notFound();
  return (
    <main className="mx-auto max-w-6xl px-6 py-12">
      <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Kit d&apos;illustration Sentinelle</h1>
      <p className="mt-2 max-w-2xl text-slate-600">Une seule grammaire : aplats, contour bleu nuit de 2 px, personnages sans visage, la Sentinelle en personnage récurrent, et l&apos;orange réservé à ce qui demande l&apos;attention.</p>

      <h2 className="mt-10 text-xl font-semibold text-slate-900">La Sentinelle</h2>
      <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
        <Tile label="En veille"><Sentinelle mood="veille" x={30} y={14} s={1} /></Tile>
        <Tile label="Alerte"><Sentinelle mood="alerte" x={14} y={20} s={0.9} /></Tile>
        <Tile label="Vérifié"><Sentinelle mood="ok" x={14} y={14} s={1} /></Tile>
      </div>

      <h2 className="mt-10 text-xl font-semibold text-slate-900">Les personnes</h2>
      <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-5">
        <Tile label="Commerçante"><Person role="commercante" skin={1} x={30} y={14} /></Tile>
        <Tile label="Comptable"><Person role="comptable" skin={0} x={30} y={14} /></Tile>
        <Tile label="Artisan"><Person role="artisan" skin={3} x={30} y={14} /></Tile>
        <Tile label="Banquier"><Person role="banquier" skin={2} x={30} y={14} /></Tile>
        <Tile label="Dirigeante"><Person role="dirigeante" skin={2} x={30} y={14} /></Tile>
      </div>

      <h2 className="mt-10 text-xl font-semibold text-slate-900">Les objets</h2>
      <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Tile label="Mail suspect"><Mail alert x={30} y={50} /></Tile>
        <Tile label="Mail vérifié"><Mail ok x={30} y={50} /></Tile>
        <Tile label="Facture (RIB surligné)"><Invoice alert x={36} y={10} /></Tile>
        <Tile label="RIB certifié"><Rib ok x={24} y={40} /></Tile>
        <Tile label="Ordinateur" w={220}><Laptop alert x={10} y={14} s={1} /></Tile>
        <Tile label="Téléphone, code validé"><Phone code ok x={48} y={14} /></Tile>
        <Tile label="Commerce"><Shop x={10} y={10} /></Tile>
        <Tile label="Banque"><Bank x={10} y={16} /></Tile>
        <Tile label="Bureaux"><Office x={30} y={10} /></Tile>
        <Tile label="Bulle"><Bubble text="C'est vous ?" w={130} x={14} y={40} /></Tile>
        <Tile label="Badge vérifié"><Verified x={58} y={50} s={1.2} /></Tile>
      </div>

      <h2 className="mt-12 text-xl font-semibold text-slate-900">Scènes composées</h2>
      <div className="mt-4 grid gap-6 md:grid-cols-2">
        {Object.entries(S).map(([name, C]) => <C key={name} className="h-auto w-full" />)}
      </div>
    </main>
  );
}
