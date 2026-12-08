"use client";

import { startTransition, useActionState, useEffect, useId, useRef, type ReactNode } from "react";
import type { StaffActionResult } from "@/core/staff/staff";

/**
 * Formulaire d'action de la console. Affiche le résultat (zone annoncée aux lecteurs d'écran) et, si le serveur
 * l'exige (action sensible), redemande un code TOTP frais avant de renvoyer le formulaire.
 */
export function StaffForm({
  action,
  children,
  submit,
  tone = "primary",
  className = "",
  confirm,
}: {
  action: (prev: StaffActionResult, form: FormData) => Promise<StaffActionResult>;
  children?: ReactNode;
  submit: string;
  tone?: "primary" | "secondary" | "danger";
  className?: string;
  confirm?: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  // Les valeurs saisies sont gardées tant que l'action n'a pas réussi (ex. code TOTP redemandé), vidées après succès
  useEffect(() => {
    if (state?.ok) form.current?.reset();
  }, [state]);
  const btn =
    tone === "danger"
      ? "bg-red-700 text-white hover:bg-red-800"
      : tone === "secondary"
        ? "border border-slate-300 bg-white text-[#0d2556] hover:bg-slate-50"
        : "bg-[#1a56cf] text-white hover:bg-[#1647ad]";
  return (
    <form
      ref={form}
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        if (confirm && !state?.stepUp && !window.confirm(confirm)) return;
        const data = new FormData(e.currentTarget);
        startTransition(() => formAction(data));
      }}
    >
      {children}
      {state?.stepUp && (
        <div className="mt-3 rounded-md border border-amber-300 bg-amber-50 p-3">
          <label htmlFor={`${id}-totp`} className="block text-sm font-medium text-amber-950">
            Code de votre application d&apos;authentification
          </label>
          <input
            id={`${id}-totp`}
            name="totp"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="\d{6}"
            maxLength={6}
            required
            autoFocus
            className="mt-1 h-10 w-36 rounded-md border border-slate-300 bg-white px-3 font-mono tracking-widest focus-visible:outline-3 focus-visible:outline-[#1a56cf]/40"
          />
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className={`inline-flex min-h-10 items-center rounded-full px-5 text-sm font-semibold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#1a56cf] disabled:opacity-60 ${btn}`}
        >
          {pending ? "En cours…" : state?.stepUp ? "Confirmer avec le code" : submit}
        </button>
        <p aria-live="polite" className={`text-sm ${state?.ok ? "text-emerald-700" : "text-red-700"}`}>
          {state?.message}
        </p>
      </div>
    </form>
  );
}
