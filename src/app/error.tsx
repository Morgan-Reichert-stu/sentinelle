"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ReportErrorButton } from "@/components/support/bug-report-button";

/**
 * Erreur inattendue dans une page (base indisponible, service lent…).
 * Message clair, une action à faire ; aucun détail technique affiché (seulement la référence).
 */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[page] erreur", error.digest ?? error.message);
  }, [error]);

  return (
    <main className="flex min-h-[70vh] items-center justify-center px-4 py-16">
      <div role="alert" className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm sm:p-10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/sentinelle-mark.svg" alt="" width={42} height={48} className="mx-auto" />
        <h1 className="mt-6 text-2xl font-bold text-[#0d2556]">Cette page n&apos;a pas pu s&apos;afficher</h1>
        <p className="mt-3 text-slate-600">
          Un service a mis trop de temps à répondre. Vos données sont intactes. Réessayez dans un instant.
        </p>
        {error.digest && <p className="mt-3 font-mono text-xs text-slate-500">Référence : {error.digest}</p>}
        <ReportErrorButton error={error} />
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={reset}
            className="inline-flex min-h-11 items-center justify-center rounded-lg bg-[#1a56cf] px-5 font-semibold text-white hover:bg-[#1647ad] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#1a56cf]"
          >
            Réessayer
          </button>
          <Link
            href="/"
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-5 font-semibold text-[#0d2556] hover:bg-slate-50 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#1a56cf]"
          >
            Revenir à l&apos;accueil
          </Link>
        </div>
      </div>
    </main>
  );
}
