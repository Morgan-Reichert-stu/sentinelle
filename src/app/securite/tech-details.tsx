import type { ReactNode } from "react";

/**
 * Bloc repliable « Détails techniques » : le dirigeant lit la phrase simple, le responsable sécurité ouvre le détail.
 * <details> natif : clavier, lecteurs d'écran, sans JavaScript.
 */
export function TechDetails({ children, label = "Détails techniques" }: { children: ReactNode; label?: string }) {
  return (
    <details className="group mt-3 rounded-xl border border-slate-200 bg-white">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-4 py-2 text-sm font-semibold text-brand-800 marker:hidden hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 [&::-webkit-details-marker]:hidden">
        {label}
        <span aria-hidden className="text-lg leading-none transition-transform group-open:rotate-45 motion-reduce:transition-none">+</span>
      </summary>
      <div className="px-4 pb-4 text-sm leading-relaxed text-slate-700">{children}</div>
    </details>
  );
}
