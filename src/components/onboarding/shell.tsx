import type { ReactNode } from "react";
import Link from "next/link";
import { Alveole } from "@/components/site/kit";
import { CookieNotice } from "@/components/cookie-notice";
import { Logo } from "@/components/logo";
import { MadeInFrance } from "@/components/made-in-france";
import { DemoBanner } from "@/components/demo-banner";

/**
 * PAGE PLEINE DE L'INSCRIPTION (création de l'espace, puis vérification du compte).
 * Une seule colonne centrée, lisible, avec un lien d'évitement, une barre du haut et un pied de page sobres.
 * La connexion, elle, garde sa mise en page en deux colonnes (src/app/(auth)/login/layout.tsx).
 */
export function OnboardingShell({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <a href="#contenu" className="sr-only z-50 rounded-md bg-white px-4 py-2 text-sm font-medium text-brand-800 shadow focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Aller au contenu
      </a>
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 w-full max-w-3xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" aria-label="Sentinelle, page d'accueil" className="rounded-md focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-brand-500">
            <Logo className="[&_img]:h-8 [&_span]:text-xl" />
          </Link>
          {aside}
        </div>
      </header>

      <main id="contenu" tabIndex={-1} className="flex-1 outline-none">
        <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
          <DemoBanner />
          {children}
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 px-4 py-5 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <ul className="flex flex-wrap gap-x-5 gap-y-1">
            {["Gratuit pour votre entreprise", "On alerte, on ne bloque jamais", "Conçu en France"].map((t) => (
              <li key={t} className="flex items-center gap-1.5"><Alveole tone="brand" className="h-3 w-2.5" /> {t}</li>
            ))}
          </ul>
          <MadeInFrance />
        </div>
      </footer>
      <CookieNotice />
    </div>
  );
}
