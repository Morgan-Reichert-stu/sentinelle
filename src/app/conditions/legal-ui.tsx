import type { ReactNode } from "react";

/** Information que l'équipe doit fournir avant l'ouverture réelle : signalée, jamais inventée. */
export function ToComplete({ children }: { children: ReactNode }) {
  return (
    <mark className="rounded bg-amber-100 px-1 py-0.5 font-medium text-amber-900 ring-1 ring-amber-300">
      [à compléter : {children}]
    </mark>
  );
}

export function LegalSection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="mt-12 scroll-mt-28 first:mt-0">
      <h2 id={id} className="text-balance text-2xl font-semibold tracking-tight text-slate-900">{title}</h2>
      <div className="mt-3 space-y-3">{children}</div>
    </section>
  );
}

export const legalLink = "font-medium text-brand-800 underline underline-offset-2 hover:text-brand-900";

/** Lien externe annoncé aux lecteurs d'écran. */
export function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={legalLink}>
      {children}
      <span className="sr-only"> (s&apos;ouvre dans un nouvel onglet)</span>
    </a>
  );
}
