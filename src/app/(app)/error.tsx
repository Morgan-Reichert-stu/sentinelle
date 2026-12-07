"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ReportErrorButton } from "@/components/support/bug-report-button";

/**
 * Erreur dans une page de la console : affichée DANS la console (menu et barre du haut restent en place),
 * pour que la personne puisse continuer ailleurs. Aucun détail technique, seulement la référence.
 */
export default function ConsoleError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[console] erreur", error.digest ?? error.message);
  }, [error]);

  return (
    <div role="alert" className="mx-auto my-10 w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
      <h1 className="text-xl font-bold text-[#0d2556]">Cette page n&apos;a pas pu s&apos;afficher</h1>
      <p className="mt-3 text-slate-600">Un service a mis trop de temps à répondre. Vos données sont intactes. Réessayez dans un instant.</p>
      {error.digest && <p className="mt-3 font-mono text-xs text-slate-500">Référence : {error.digest}</p>}
      <ReportErrorButton error={error} />
      <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
        <button
          type="button"
          onClick={reset}
          className="inline-flex min-h-11 items-center justify-center rounded-lg bg-[#1a56cf] px-5 font-semibold text-white hover:bg-[#1647ad] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#1a56cf]"
        >
          Réessayer
        </button>
        <Link
          href="/a-traiter"
          className="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-5 font-semibold text-[#0d2556] hover:bg-slate-50 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#1a56cf]"
        >
          Voir ce qui est à traiter
        </Link>
      </div>
    </div>
  );
}
