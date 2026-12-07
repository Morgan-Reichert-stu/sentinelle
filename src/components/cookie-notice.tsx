"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Cookie } from "lucide-react";

/**
 * BANDEAU D'INFORMATION SUR LES COOKIES.
 * Sentinelle n'utilise QUE des cookies nécessaires (session de connexion, reconnaissance de l'appareil pour les
 * alertes de nouvelle connexion, mode démo) : aucun cookie de mesure d'audience ni publicitaire. Ces cookies sont
 * exemptés de consentement (CNIL, lignes directrices cookies, art. 82 loi Informatique et libertés) : un bouton
 * « Refuser » serait trompeur puisqu'il n'y aurait rien à refuser. On informe, une fois, et on renvoie vers la politique.
 * Si un jour un traceur non nécessaire est ajouté, ce bandeau devra devenir un vrai recueil de consentement.
 *
 * ACCESSIBILITÉ (WCAG 1.4.10, 2.4.3, 2.4.11) :
 * - rendu tout en haut du document (juste après le lien « Aller au contenu ») : atteint dès les premières tabulations ;
 * - jamais plus haut que l'écran (défilement interne) et, sur un écran très bas (zoom 400 %), placé dans le flux
 *   en haut de page au lieu de flotter : rien n'est coupé ;
 * - sa hauteur est publiée dans --cookie-h : la page garde une marge de défilement pour que le focus ne passe pas dessous ;
 * - après « J'ai compris », le focus va au contenu principal (il n'est jamais perdu).
 */
const KEY = "sentinelle-cookies-informed";

export function CookieNotice() {
  const [show, setShow] = useState(false);
  const [host, setHost] = useState<HTMLElement | null>(null);
  const box = useRef<HTMLElement>(null);

  useEffect(() => {
    try {
      if (localStorage.getItem(KEY)) return;
    } catch { return; /* stockage indisponible : on n'affiche rien plutôt que d'insister */ }
    // Conteneur placé au début du document, après le lien d'évitement s'il existe.
    const el = document.createElement("div");
    el.dataset.cookieNotice = "";
    // Repère explicite posé par les mises en page (data-skip-link sur le conteneur du lien). À défaut (pages pas
    // encore marquées), juste après le lien quand son parent est un bloc simple ; sinon, haut du document.
    const skipWrap = document.querySelector("[data-skip-link]");
    const skip = skipWrap ? null : document.querySelector('body a[href="#contenu"]');
    if (skipWrap) skipWrap.after(el);
    else if (skip?.parentElement && getComputedStyle(skip.parentElement).display === "block") skip.after(el);
    else document.body.prepend(el);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- le stockage local et le DOM ne sont lisibles qu'après l'hydratation
    setHost(el);
    setShow(true);
    return () => el.remove();
  }, []);

  // Marge de défilement = hauteur du bandeau (lue par html { scroll-padding-bottom } dans globals.css).
  useEffect(() => {
    const node = box.current;
    if (!show || !node) return;
    const root = document.documentElement;
    const update = () => {
      const fixed = getComputedStyle(node).position === "fixed";
      root.style.setProperty("--cookie-h", fixed ? `${Math.ceil(node.getBoundingClientRect().height) + 16}px` : "0px");
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(node);
    window.addEventListener("resize", update);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", update);
      root.style.removeProperty("--cookie-h");
    };
  }, [show, host]);

  if (!show || !host) return null;

  const close = () => {
    try { localStorage.setItem(KEY, new Date().toISOString()); } catch { /* rien */ }
    setShow(false);
    // Le bouton disparaît : on rend le focus au contenu principal plutôt que de le laisser se perdre.
    requestAnimationFrame(() => {
      const main = document.getElementById("contenu") ?? document.querySelector("main");
      if (!main) return;
      if (!main.hasAttribute("tabindex")) main.setAttribute("tabindex", "-1");
      main.focus({ preventScroll: true });
    });
  };

  return createPortal(
    <section
      ref={box}
      aria-labelledby="cookie-notice-title"
      className="fixed inset-x-3 bottom-3 z-50 mx-auto max-h-[calc(100dvh-1.5rem)] max-w-xl overflow-y-auto overscroll-contain rounded-2xl border border-slate-300 bg-white p-4 shadow-[0_12px_40px_-12px_rgba(13,37,86,0.35)] sm:inset-x-auto sm:bottom-5 sm:left-5 sm:mx-0 sm:max-w-md [@media(max-height:30rem)]:static [@media(max-height:30rem)]:m-3 [@media(max-height:30rem)]:max-h-none [@media(max-height:30rem)]:max-w-none [@media(max-height:30rem)]:shadow-none"
    >
      <div className="flex gap-3">
        <Cookie aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-brand-700" />
        <div className="min-w-0 text-sm text-slate-700">
          <p id="cookie-notice-title" className="font-semibold text-slate-900">Uniquement des cookies nécessaires</p>
          <p className="mt-1">
            Ils servent à vous garder connecté et à protéger votre compte. Aucune mesure d&apos;audience, aucune publicité&nbsp;: rien à accepter ni à refuser.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
            <button type="button" onClick={close} className="inline-flex h-11 items-center rounded-full bg-brand-700 px-5 font-semibold text-white transition-colors hover:bg-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700">
              J&apos;ai compris
            </button>
            <Link href="/confidentialite" className="py-2 text-brand-800 underline underline-offset-4 hover:text-brand-900">En savoir plus sur les cookies</Link>
          </div>
        </div>
      </div>
    </section>,
    host,
  );
}
