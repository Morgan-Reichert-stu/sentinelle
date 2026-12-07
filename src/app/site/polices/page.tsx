import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { env } from "@/lib/env";
import { Figtree, IBM_Plex_Mono, Overpass, Public_Sans, Raleway, Red_Hat_Display, Red_Hat_Text } from "next/font/google";
import { AlertTriangle, ArrowRight, ShieldCheck } from "lucide-react";

export const metadata: Metadata = { title: "Polices du site : comparaison", robots: { index: false } };

/** Page de travail : la même maquette (hero, chiffre, IBAN, ligne de console) dans chaque police candidate. */
const figtree = Figtree({ subsets: ["latin"], weight: ["400", "600"] });
const raleway = Raleway({ subsets: ["latin"], weight: ["600", "700"] });
const publicSans = Public_Sans({ subsets: ["latin"], weight: ["400", "600", "700"] });
const redHatDisplay = Red_Hat_Display({ subsets: ["latin"], weight: ["600", "700"] });
const redHatText = Red_Hat_Text({ subsets: ["latin"], weight: ["400", "500"] });
const overpass = Overpass({ subsets: ["latin"], weight: ["400", "600", "700"] });
const plexMono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"] });

const OPTIONS = [
  { id: "1", name: "Raleway (titres) + Figtree (texte)", note: "Votre proposition : titres élégants et affinés, texte inchangé.", heading: raleway.className, body: figtree.className, mono: plexMono.className, headingWeight: "font-bold" },
  { id: "2", name: "Public Sans", note: "Police du gouvernement américain (design system officiel) : neutre, solide, très institutionnelle.", heading: publicSans.className, body: publicSans.className, mono: plexMono.className, headingWeight: "font-bold" },
  { id: "3", name: "Red Hat Display + Red Hat Text", note: "Sérieuse et nette, deux variantes pensées pour les titres et pour le texte : « entreprise de confiance ».", heading: redHatDisplay.className, body: redHatText.className, mono: plexMono.className, headingWeight: "font-bold" },
  { id: "4", name: "Overpass", note: "Inspirée de la signalétique routière (Highway Gothic) : lisible de loin, rassurante, officielle.", heading: overpass.className, body: overpass.className, mono: plexMono.className, headingWeight: "font-bold" },
  { id: "0", name: "Figtree seule (actuelle)", note: "Pour comparer.", heading: figtree.className, body: figtree.className, mono: figtree.className, headingWeight: "font-semibold" },
];

export default function FontsPage() {
  // Page de travail : visible seulement sur l'instance de démonstration (jamais sur l'instance réelle)
  if (!env.DEMO_MODE) notFound();
  return (
    <main className="mx-auto max-w-6xl px-6 py-12">
      <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Polices possibles pour Sentinelle</h1>
      <p className="mt-2 text-slate-600">La même maquette dans chaque police : titre du site, chiffre clé, IBAN et une ligne de la console.</p>

      <div className="mt-10 space-y-14">
        {OPTIONS.map((o) => (
          <section key={o.id} aria-labelledby={`f-${o.id}`} className={o.body}>
            <div className="mb-3 flex flex-wrap items-baseline gap-x-3">
              <h2 id={`f-${o.id}`} className="text-lg font-semibold text-slate-900">{o.id !== "0" ? `${o.id}. ` : ""}{o.name}</h2>
              <p className="text-sm text-slate-600">{o.note}</p>
            </div>

            <div className="overflow-hidden rounded-2xl border border-slate-200 shadow-sm">
              {/* Héros */}
              <div className="bg-brand-900 px-8 py-10 text-white">
                <p className="text-sm font-semibold text-brand-200">Le service de confiance des TPE et PME</p>
                <p className={`${o.heading} ${o.headingWeight} mt-3 max-w-2xl text-5xl leading-[1.08] tracking-tight`}>Sachez à qui vous parlez et qui vous payez.</p>
                <p className="mt-4 max-w-lg text-lg leading-relaxed text-brand-100">Faux RIB, faux dirigeant, faux fournisseur&nbsp;: Sentinelle vérifie avant que l&apos;argent ne parte, même quand vous n&apos;êtes pas là.</p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <span className="inline-flex h-11 items-center rounded-full bg-white px-6 text-[15px] font-semibold text-brand-900">Essayer gratuitement</span>
                  <span className="inline-flex h-11 items-center rounded-full border border-white/40 px-6 text-[15px] font-medium">Vérifier un RIB</span>
                </div>
              </div>

              {/* Chiffre, IBAN, console */}
              <div className="grid gap-6 bg-white p-8 md:grid-cols-[auto_1fr]">
                <div className="md:border-r md:border-slate-200 md:pr-8">
                  <p className={`${o.heading} ${o.headingWeight} text-5xl tabular-nums tracking-tight text-slate-900`}>+170&nbsp;%</p>
                  <p className="mt-1 text-sm text-slate-600">de fraudes au virement en 2025.</p>
                </div>
                <div className="space-y-4">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-500">IBAN déclaré</p>
                    <p className={`${o.mono} mt-1 text-lg tabular-nums text-slate-900`}>FR76 3000 6000 0112 3456 7890 189 · SIREN 812 456 788</p>
                  </div>
                  <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
                    <AlertTriangle aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-slate-900">Nouvel IBAN pour Transports Rapides du Rhône</p>
                      <p className="text-sm text-slate-700">Différent de l&apos;IBAN certifié par le fournisseur. Demandez-lui confirmation avant de payer 12&nbsp;480,00&nbsp;€.</p>
                    </div>
                    <span className="hidden shrink-0 items-center gap-1 text-sm font-medium text-brand-700 sm:inline-flex">Demander <ArrowRight aria-hidden className="h-4 w-4" /></span>
                  </div>
                  <p className="flex items-center gap-2 text-sm text-emerald-800"><ShieldCheck aria-hidden className="h-4 w-4" /> Expéditeur certifié : Cabinet Fidelis Expertise · Niveau 4</p>
                </div>
              </div>
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
