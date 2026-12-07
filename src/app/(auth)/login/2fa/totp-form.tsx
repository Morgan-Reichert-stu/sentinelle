"use client";

import { useActionState } from "react";
import { ShieldCheck } from "lucide-react";
import { Button, FormError, Input } from "@/components/ui";
import { cancelTotpLogin, verifyTotpLogin } from "./actions";

export function TotpForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(verifyTotpLogin, undefined);
  return (
    <div className="space-y-5">
      <form action={action} className="space-y-4">
        <input type="hidden" name="next" value={next ?? "/"} />
        <label htmlFor="code" className="sr-only">Code de l&apos;application d&apos;authentification</label>
        <Input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} required autoFocus placeholder="••••••" className="h-14 text-center font-mono text-2xl tracking-[0.6em]" aria-invalid={!!state?.error || undefined} />
        <FormError message={state?.error} />
        <Button type="submit" className="h-11 w-full" disabled={pending}>
          <ShieldCheck className="h-4 w-4" /> {pending ? "Vérification…" : "Valider"}
        </Button>
      </form>
      <details className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600">
        <summary className="cursor-pointer text-slate-700">Je n&apos;ai plus accès à mon application</summary>
        <p className="mt-2">Pour votre sécurité, Sentinelle ne peut pas désactiver la double authentification à distance. Demandez à un administrateur de votre entreprise de réinitialiser votre accès (Réglages &gt; Équipe).</p>
        <form action={cancelTotpLogin}><button className="mt-2 text-brand-700 hover:underline">Se déconnecter</button></form>
      </details>
    </div>
  );
}
