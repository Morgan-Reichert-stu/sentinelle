"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Cookie } from "lucide-react";

/**
 * BANDEAU D'INFORMATION SUR LES COOKIES.
 * Sentinelle n'utilise QUE des cookies nécessaires (session de connexion, reconnaissance de l'appareil pour les
 * alertes de nouvelle connexion, mode démo) : aucun cookie de mesure d'audience ni publicitaire. Ces cookies sont
 * exemptés de consentement (CNIL, lignes directrices cookies, art. 82 loi Informatique et libertés) : un bouton
 * « Refuser » serait trompeur puisqu'il n'y aurait rien à refuser. On informe, une fois, et on renvoie vers la politique.
 * Si un jour un traceur non nécessaire est ajouté, ce bandeau devra devenir un vrai recueil de consentement.
 */
const KEY = "sentinelle-cookies-informed";

export function CookieNotice() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- le stockage local n'est lisible qu'après l'hydratation
      if (!localStorage.getItem(KEY)) setShow(true);
    } catch { /* stockage indisponible : on n'affiche rien plutôt que d'insister */ }
  }, []);
  if (!show) return null;
  const close = () => {
    try { localStorage.setItem(KEY, new Date().toISOString()); } catch { /* rien */ }
    setShow(false);
  };
  return (
    <section
      aria-label="Information sur les cookies"
      className="fixed inset-x-3 bottom-24 z-50 mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_12px_40px_-12px_rgba(13,37,86,0.35)] sm:inset-x-auto sm:bottom-5 sm:left-5 sm:mx-0 sm:max-w-md"
    >
      <div className="flex gap-3">
        <Cookie aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-brand-700" />
        <div className="text-sm text-slate-700">
          <p className="font-semibold text-slate-900">Uniquement des cookies nécessaires</p>
          <p className="mt-1">
            Ils servent à vous garder connecté et à protéger votre compte. Aucune mesure d&apos;audience, aucune publicité&nbsp;: rien à accepter ni à refuser.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
            <button type="button" onClick={close} className="inline-flex h-10 items-center rounded-full bg-brand-700 px-5 font-semibold text-white transition-colors hover:bg-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700">
              J&apos;ai compris
            </button>
            <Link href="/confidentialite" className="text-brand-800 underline underline-offset-4 hover:text-brand-900">En savoir plus</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
