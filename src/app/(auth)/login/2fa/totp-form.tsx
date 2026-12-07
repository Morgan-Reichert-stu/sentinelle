"use client";

import { useActionState, useEffect, useRef } from "react";
import { ShieldCheck } from "lucide-react";
import { Button, Input } from "@/components/ui";
import { cancelTotpLogin, verifyTotpLogin } from "./actions";

export function TotpForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(verifyTotpLogin, undefined);
  const input = useRef<HTMLInputElement>(null);
  // Après une erreur, le focus revient sur le champ : l'erreur, reliée au champ, est lue tout de suite.
  useEffect(() => { if (state?.error) input.current?.focus(); }, [state]);
  return (
    <div className="space-y-5">
      <form action={action} onSubmit={(e) => { if (pending) e.preventDefault(); }} className="space-y-4">
        <input type="hidden" name="next" value={next ?? "/"} />
        <label htmlFor="code" className="sr-only">Code de l&apos;application d&apos;authentification</label>
        <div>
        <Input ref={input} id="code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} required autoFocus placeholder="••••••" className="h-14 text-center font-mono text-2xl tracking-[0.6em]" aria-invalid={!!state?.error || undefined} aria-describedby={state?.error ? "totp-error totp-help" : "totp-help"} />
        {state?.error && (
          <p id="totp-error" role="alert" className="mt-2 rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800">
            <span className="sr-only">Erreur : </span>{state.error}
          </p>
        )}
        </div>
        <Button type="submit" className="h-11 w-full aria-disabled:cursor-wait aria-disabled:opacity-70" aria-disabled={pending || undefined}>
          <ShieldCheck aria-hidden className="h-4 w-4" /> {pending ? "Vérification…" : "Valider"}
        </Button>
      </form>
      <details className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600">
        <summary className="cursor-pointer text-slate-700">Je n&apos;ai plus accès à mon application</summary>
        <p className="mt-2">Pour votre sécurité, Sentinelle ne peut pas désactiver la double authentification à distance. Demandez à un administrateur de votre entreprise de réinitialiser votre accès (Réglages &gt; Équipe).</p>
        <form action={cancelTotpLogin}><button className="mt-2 min-h-11 text-brand-700 underline underline-offset-4 hover:text-brand-900">Se déconnecter</button></form>
      </details>
    </div>
  );
}
