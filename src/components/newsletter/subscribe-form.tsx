"use client";

import { useActionState } from "react";
import { CheckCircle2, Mail } from "lucide-react";
import { subscribeNewsletter, type SubscribeState } from "@/app/newsletter/actions";
import { Button, Input, cn } from "@/components/ui";

/** Formulaire d'inscription à la lettre mensuelle « Le mois de la fraude ». */
export function SubscribeForm({ className, defaultEmail }: { className?: string; defaultEmail?: string }) {
  const [state, action, pending] = useActionState<SubscribeState, FormData>(subscribeNewsletter, null);

  if (state?.ok) {
    return (
      <div role="status" className={cn("flex items-start gap-3 rounded-2xl border border-green-200 bg-green-50 p-4 text-green-900", className)}>
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
        <div>
          <p className="font-semibold">Inscription confirmée : prochain numéro le 1er du mois</p>
          <p className="mt-0.5 text-sm text-green-800">1 mail par mois, désinscription en un clic.</p>
        </div>
      </div>
    );
  }

  return (
    <form action={action} className={cn("space-y-2", className)} noValidate>
      <div className="relative flex flex-col gap-2 sm:flex-row">
        <label htmlFor="newsletter-email" className="sr-only">Adresse e-mail</label>
        <div className="relative flex-1">
          <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            id="newsletter-email"
            name="email"
            type="email"
            required
            autoComplete="email"
            inputMode="email"
            maxLength={254}
            defaultValue={defaultEmail}
            placeholder="vous@entreprise.fr"
            aria-invalid={state?.ok === false || undefined}
            aria-describedby="newsletter-help"
            className="pl-9"
          />
        </div>
        <Button type="submit" disabled={pending} className="shrink-0">
          {pending ? "Inscription…" : "M'abonner"}
        </Button>
      </div>
      {state?.ok === false && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      <p id="newsletter-help" className="text-xs text-slate-500">1 mail par mois, désinscription en un clic.</p>
    </form>
  );
}
