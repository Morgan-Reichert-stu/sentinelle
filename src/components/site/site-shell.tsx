import type { ReactNode } from "react";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { Honeycomb, Updated } from "@/components/site/kit";
import { CookieNotice } from "@/components/cookie-notice";
import { QuizInvite } from "@/components/site/quiz-invite";
import { AnnouncementBanner } from "@/components/support/announcement-banner";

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
      <AnnouncementBanner audience="public" />
      <main id="contenu" tabIndex={-1} className="outline-none">{children}</main>
      <SiteFooter />
      <CookieNotice />
      <QuizInvite />
    </div>
  );
}

/**
 * En-tête de page de contenu : bleu nuit + motif d'alvéoles du logo, titre, chapeau,
 * et à droite une illustration propre à la page (`art`) pour qu'on sache où l'on est.
 */
export function PageHero({ title, lead, children, art, updated }: { title: string; lead: ReactNode; children?: ReactNode; art?: ReactNode; updated?: string }) {
  return (
    <section className="relative isolate overflow-hidden bg-brand-900 text-white">
      {/* Une seule touche Balise par écran : si la page a son schéma, le motif reste bleu */}
      <Honeycomb className="-z-10 hidden md:block" accent={!art} />
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-6 py-14 sm:py-16 lg:grid-cols-[1.25fr_1fr]">
        <div>
          <h1 className="max-w-3xl text-balance text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl">{title}</h1>
          <p className="mt-5 max-w-2xl text-pretty text-lg leading-relaxed text-brand-100">{lead}</p>
          {updated && <div className="mt-4"><Updated date={updated} dark /></div>}
          {children}
        </div>
        {/* La scène du kit d'illustration (elle porte son propre titre accessible) : sous le texte sur tablette, à droite sur grand écran ; masquée sur téléphone pour garder le contenu utile en haut */}
        {art && <div className="hidden w-full max-w-md justify-self-center sm:block lg:max-w-none lg:justify-self-end">{art}</div>}
      </div>
    </section>
  );
}
