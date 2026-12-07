import type { ReactNode } from "react";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";

/**
 * Coquille commune des pages du site public : lien d'évitement, en-tête, contenu principal, pied de page.
 * Les pages de contenu (Comment ça marche, Connecteurs…) s'en servent ; la page d'accueil /site aussi.
 */
export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-white text-slate-700">
      <a href="#contenu" className="sr-only z-50 rounded-md bg-white px-4 py-2 text-sm font-medium text-brand-800 shadow focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Aller au contenu
      </a>
      <SiteHeader />
      <main id="contenu" tabIndex={-1} className="outline-none">{children}</main>
      <SiteFooter />
    </div>
  );
}

/** En-tête de page de contenu : titre, chapeau, sur le bleu nuit de la marque. Sobre, sans étiquette ni dégradé. */
export function PageHero({ title, lead, children }: { title: string; lead: ReactNode; children?: ReactNode }) {
  return (
    <section className="bg-brand-900 text-white">
      <div className="mx-auto max-w-6xl px-6 py-16 sm:py-20">
        <h1 className="max-w-3xl text-balance text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl">{title}</h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-brand-100">{lead}</p>
        {children}
      </div>
    </section>
  );
}
