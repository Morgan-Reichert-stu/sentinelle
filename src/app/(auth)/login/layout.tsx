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
    <>
    {/* Lien d'évitement : premier élément de la page, hors de la grille (le bandeau cookies se place juste après, repéré par data-skip-link) */}
    <div data-skip-link="">
      <a href="#contenu" className="sr-only z-50 rounded-md bg-white px-4 py-2 text-sm font-medium text-brand-800 shadow focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Aller au contenu
      </a>
    </div>
    <div className="grid min-h-screen lg:h-screen lg:grid-cols-[1fr_1fr] lg:overflow-hidden">
      {/* Sur grand écran, cette colonne défile seule : elle garde sous son contenu la hauteur du bandeau cookies
          (--cookie-h) et la même marge de défilement, pour que le focus ne passe jamais dessous (WCAG 2.4.11).
          my-auto plutôt que justify-center : centré quand tout tient, jamais coupé en haut quand ça déborde. */}
      <div className="flex flex-col overflow-y-auto px-6 py-12 sm:px-12 lg:scroll-pb-[max(1.5rem,var(--cookie-h,0px))] lg:pb-[calc(3rem+var(--cookie-h,0px))]">
        <div className="mx-auto my-auto w-full max-w-md">
          <header className="mb-10">
            <Link href="/site" aria-label="Sentinelle, accueil" translate="no" className="inline-block rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-700"><Logo /></Link>
          </header>
          <main id="contenu" tabIndex={-1} className="outline-none">
            <DemoBanner />
            {children}
          </main>
          <footer className="mt-8 border-t border-slate-200 pt-4 text-xs text-slate-600">
            <MadeInFrance className="mb-3 flex justify-center text-slate-600 lg:hidden" />
            <nav aria-label="Informations légales">
              <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1">
                <li><Link href="/mentions-legales" className="inline-block py-1.5 underline underline-offset-4 hover:text-slate-900">Mentions légales</Link></li>
                <li><Link href="/confidentialite" className="inline-block py-1.5 underline underline-offset-4 hover:text-slate-900">Confidentialité</Link></li>
                <li><Link href="/accessibilite" className="inline-block py-1.5 underline underline-offset-4 hover:text-slate-900">Accessibilité : partiellement conforme</Link></li>
              </ul>
            </nav>
          </footer>
        </div>
      </div>

      <aside aria-label="Pourquoi Sentinelle" className="relative isolate hidden overflow-hidden bg-brand-900 text-white lg:flex lg:flex-col lg:justify-center lg:px-16 lg:py-12">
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
    </>
  );
}
