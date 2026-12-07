import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page introuvable", robots: { index: false } };

/** 404 en français : la page n'existe pas (ou n'est pas disponible sur cette instance). */
export default function NotFound() {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f5f7fb] px-4 py-16">
      {/* Forme décorative (orange Balise, formes seulement) */}
      <svg aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 opacity-15" viewBox="0 0 100 100">
        <polygon points="50,4 92,28 92,72 50,96 8,72 8,28" fill="#f08a24" />
      </svg>
      <div className="relative w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm sm:p-10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/sentinelle-mark.svg" alt="" width={42} height={48} className="mx-auto" />
        <p className="mt-6 font-mono text-sm font-semibold text-[#1a56cf]">Erreur 404</p>
        <h1 className="mt-2 text-2xl font-bold text-[#0d2556] sm:text-3xl">Cette page n&apos;existe pas</h1>
        <p className="mt-3 text-slate-600">
          L&apos;adresse est peut-être mal saisie, ou la page a été déplacée. Rien n&apos;a été perdu.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center justify-center rounded-lg bg-[#1a56cf] px-5 font-semibold text-white hover:bg-[#1647ad] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#1a56cf]"
          >
            Revenir à l&apos;accueil
          </Link>
          <Link
            href="/guide"
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-5 font-semibold text-[#0d2556] hover:bg-slate-50 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#1a56cf]"
          >
            Consulter le guide
          </Link>
        </div>
      </div>
    </main>
  );
}
