"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { IconVerdict } from "@/components/illustrations/icons";

/**
 * FENÊTRE DE BIENVENUE (première visite du site public).
 * Propose le questionnaire anonyme « Ce service vous correspond-il ? » pour éviter de parcourir tout le site.
 * Affichée une seule fois : on note dans le stockage local qu'elle a été proposée (aucune donnée personnelle,
 * aucune mesure d'audience). Fenêtre modale native (<dialog>) : focus piégé, Échap pour fermer, retour du focus.
 */
const KEY = "sentinelle-questionnaire-propose";
const HIDDEN_ON = ["/site/questionnaire", "/mentions-legales", "/confidentialite", "/accessibilite", "/conditions"];

export function QuizInvite() {
  const ref = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (HIDDEN_ON.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return;
    let seen = true;
    try { seen = !!localStorage.getItem(KEY); } catch { /* stockage indisponible : on ne dérange pas */ }
    if (seen) return;
    const t = window.setTimeout(() => {
      try { localStorage.setItem(KEY, "1"); } catch { /* rien */ }
      setReady(true);
    }, 2500);
    return () => window.clearTimeout(t);
  }, [pathname]);

  useEffect(() => {
    if (ready && ref.current && !ref.current.open) ref.current.showModal();
  }, [ready]);

  if (!ready) return null;
  const close = () => ref.current?.close();

  return (
    <dialog
      ref={ref}
      aria-labelledby="quiz-invite-titre"
      aria-describedby="quiz-invite-texte"
      onClick={(e) => { if (e.target === e.currentTarget) close(); }}
      className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-3xl bg-white p-0 text-slate-700 shadow-[0_24px_60px_-20px_rgba(13,37,86,0.45)] backdrop:bg-slate-950/55 backdrop:backdrop-blur-[2px]"
    >
      <div className="relative p-6 sm:p-8">
        <button
          type="button"
          onClick={close}
          aria-label="Fermer"
          className="absolute right-3 top-3 grid h-11 w-11 place-items-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-800"
        >
          <X aria-hidden className="h-5 w-5" />
        </button>
        <IconVerdict className="h-14 w-auto" />
        <h2 id="quiz-invite-titre" className="mt-4 font-display text-2xl font-semibold tracking-tight text-slate-900">
          Découvrez tout de suite si Sentinelle vous correspond
        </h2>
        <div id="quiz-invite-texte" className="mt-3 space-y-2 leading-relaxed">
          <p>Cinq questions, une minute. Vous saurez ce que Sentinelle peut faire pour vous, sans avoir à parcourir tout le site.</p>
          <p className="text-sm text-slate-600">Questionnaire anonyme&nbsp;: vos réponses restent dans votre navigateur, rien n&apos;est envoyé ni enregistré.</p>
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link
            href="/site/questionnaire"
            autoFocus
            onClick={close}
            className="inline-flex h-11 items-center rounded-full bg-brand-700 px-6 font-semibold text-white hover:bg-brand-800"
          >
            Répondre aux 5 questions
          </Link>
          <button type="button" onClick={close} className="inline-flex h-11 items-center rounded-full px-4 font-medium text-slate-700 hover:bg-slate-100">
            Plus tard, je visite le site
          </button>
        </div>
      </div>
    </dialog>
  );
}
