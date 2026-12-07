"use client";

import { useId, useRef, useState, useTransition } from "react";
import { usePathname } from "next/navigation";
import { submitBugReport, type BugReportInput } from "@/core/support/bug-reports";
import { addCrumb, getBreadcrumbs } from "./breadcrumbs";

/**
 * « Signaler un problème » : bouton discret + fenêtre accessible (<dialog> natif : focus piégé, Échap ferme).
 * Envoie le fil d'actions anonymisé ; l'entreprise n'est jointe que si la case est cochée.
 * `reportError(error)` sert aux pages d'erreur : « Signaler cette erreur » en un clic.
 */
function context(): BugReportInput["context"] {
  return {
    viewport: `${window.innerWidth}x${window.innerHeight}`,
    ua: navigator.userAgent.slice(0, 300),
    lang: navigator.language,
  };
}

function firstStackLine(stack: string | undefined) {
  return (stack ?? "").split("\n").find((l) => l.trim().startsWith("at ") || l.includes("@"))?.trim().slice(0, 300);
}

/** Envoi immédiat d'une erreur (page d'erreur). Ne joint jamais l'entreprise. */
export async function reportError(error: Error & { digest?: string }, message = "") {
  addCrumb("error", `page d'erreur : ${error.message}`);
  return submitBugReport({
    route: window.location.pathname,
    message,
    contact: false,
    error: { message: error.message?.slice(0, 500), digest: error.digest, stack: firstStackLine(error.stack) },
    breadcrumbs: getBreadcrumbs(),
    context: context(),
  });
}

/** Bouton « Signaler cette erreur » pour error.tsx. */
export function ReportErrorButton({ error }: { error: Error & { digest?: string } }) {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  return (
    <div className="mt-4 text-sm">
      {state === "sent" ? (
        <p role="status" className="text-emerald-700">Merci, l&apos;équipe Sentinelle a reçu le signalement.</p>
      ) : (
        <button
          type="button"
          disabled={state === "sending"}
          onClick={async () => {
            setState("sending");
            const r = await reportError(error).catch(() => ({ ok: false }));
            setState(r.ok ? "sent" : "failed");
          }}
          className="font-semibold text-[#1a56cf] underline underline-offset-4 hover:text-[#0d2556] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#1a56cf] disabled:opacity-60"
        >
          {state === "sending" ? "Envoi…" : "Signaler cette erreur"}
        </button>
      )}
      {state === "failed" && <p role="alert" className="mt-1 text-red-700">L&apos;envoi a échoué. Réessayez dans un instant.</p>}
    </div>
  );
}

export function BugReportButton({ className = "" }: { className?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();
  const [pending, start] = useTransition();
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const id = useId();

  const open = () => {
    setResult(null);
    dialog.current?.showModal();
  };

  return (
    <>
      <button
        type="button"
        onClick={open}
        className={`inline-flex min-h-9 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-[#0d2556] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#1a56cf] ${className}`}
      >
        <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M10 6.5v4M10 13.5h.01M3.5 16.5h13L10 3.5l-6.5 13Z" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Signaler un problème
      </button>

      <dialog
        ref={dialog}
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-desc`}
        className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-xl backdrop:bg-[#0d2556]/40"
      >
        <form
          className="p-6"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            start(async () => {
              const r = await submitBugReport({
                route: pathname ?? window.location.pathname,
                message: String(fd.get("message") ?? "").slice(0, 2000),
                contact: fd.get("contact") === "on",
                error: null,
                breadcrumbs: getBreadcrumbs(),
                context: context(),
              }).catch(() => ({ ok: false, message: "Le signalement n'a pas pu être envoyé. Réessayez dans un instant." }));
              setResult(r);
              if (r.ok) e.currentTarget?.reset();
            });
          }}
        >
          <h2 id={`${id}-title`} className="font-heading text-lg font-bold text-[#0d2556]">Signaler un problème</h2>
          <p id={`${id}-desc`} className="mt-1 text-sm text-slate-600">
            Nous joignons la page et vos dernières actions, sans aucune valeur saisie ni donnée personnelle (adresses, IBAN, numéros masqués).
          </p>

          <label htmlFor={`${id}-msg`} className="mt-4 block text-sm font-medium">
            Ce qui s&apos;est passé <span className="font-normal text-slate-500">(facultatif)</span>
          </label>
          <textarea
            id={`${id}-msg`}
            name="message"
            rows={4}
            maxLength={2000}
            className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus-visible:border-[#1a56cf] focus-visible:outline-3 focus-visible:outline-[#1a56cf]/30"
          />

          <div className="mt-3 flex items-start gap-2">
            <input id={`${id}-contact`} name="contact" type="checkbox" className="mt-1 size-4 accent-[#1a56cf]" />
            <label htmlFor={`${id}-contact`} className="text-sm">
              Je peux être recontacté (joindre l&apos;identifiant de mon entreprise)
            </label>
          </div>

          <div aria-live="polite" className="min-h-6 pt-3 text-sm">
            {result && <p className={result.ok ? "text-emerald-700" : "text-red-700"}>{result.message}</p>}
          </div>

          <div className="mt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              className="inline-flex min-h-10 items-center rounded-md border border-slate-300 px-4 text-sm font-semibold text-[#0d2556] hover:bg-slate-50 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#1a56cf]"
            >
              {result?.ok ? "Fermer" : "Annuler"}
            </button>
            <button
              type="submit"
              disabled={pending}
              className="inline-flex min-h-10 items-center rounded-md bg-[#1a56cf] px-4 text-sm font-semibold text-white hover:bg-[#1647ad] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#1a56cf] disabled:opacity-60"
            >
              {pending ? "Envoi…" : "Envoyer"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
