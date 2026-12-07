import Link from "next/link";
import { Logo } from "@/components/logo";
import { HexList, Honeycomb } from "@/components/site/kit";
import { CookieNotice } from "@/components/cookie-notice";
import { MadeInFrance } from "@/components/made-in-france";
import { DemoBanner } from "@/components/demo-banner";
import { FRAUD_STATS } from "@/core/site/fraud-stats";

/**
 * Connexion : le formulaire à gauche ; à droite, le même discours que le site
 * (bleu nuit, la promesse, les chiffres officiels de la fraude avec leur source).
 */
export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:h-screen lg:grid-cols-[1fr_1fr] lg:overflow-hidden">
      <div className="flex flex-col justify-center overflow-y-auto px-6 py-12 sm:px-12">
        <div className="mx-auto w-full max-w-md">
          <Link href="/site" aria-label="Sentinelle, accueil" translate="no" className="mb-10 inline-block rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-700"><Logo /></Link>
          <DemoBanner />
          {children}
          <MadeInFrance className="mt-8 flex justify-center lg:hidden" />
        </div>
      </div>

      <aside className="relative isolate hidden overflow-hidden bg-brand-900 text-white lg:flex lg:flex-col lg:justify-center lg:px-16 lg:py-12">
        <Honeycomb className="-z-10" />
        <div className="max-w-md">
          <h2 className="text-balance text-4xl font-semibold leading-[1.1] tracking-tight">Ne payez plus jamais un escroc.</h2>
          <p className="mt-3 text-brand-100">Conçu en France pour les TPE et PME.</p>

          <dl className="mt-10 space-y-6 border-t border-white/15 pt-8">
            {FRAUD_STATS.map((x) => (
              <div key={x.value} className="flex items-baseline gap-5">
                <dt className="w-24 shrink-0 whitespace-nowrap text-3xl font-semibold tabular-nums tracking-tight">{x.value}</dt>
                <dd className="text-sm leading-snug text-brand-100">
                  {x.label}{" "}
                  <a href={x.href} target="_blank" rel="noopener noreferrer" className="whitespace-nowrap text-xs text-brand-200 underline underline-offset-2 hover:text-white">{x.source}<span className="sr-only"> (s&apos;ouvre dans un nouvel onglet)</span></a>
                </dd>
              </div>
            ))}
          </dl>

          <div className="mt-10 border-t border-white/15 pt-8 text-sm">
            <HexList dark items={["Gratuit pour votre entreprise, protection comprise", "On alerte, on ne bloque jamais", "Vérifié aux registres officiels français"]} />
          </div>
          <MadeInFrance inverted className="mt-8" />
        </div>
      </aside>
      <CookieNotice />
    </div>
  );
}
