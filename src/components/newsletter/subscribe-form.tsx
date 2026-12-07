"use client";

import { useActionState, useEffect, useRef } from "react";
import Link from "next/link";
import { AlertTriangle, Mail, MailCheck } from "lucide-react";
import { subscribeNewsletter, type SubscribeState } from "@/app/newsletter/actions";
import { Button, Input, cn } from "@/components/ui";

/**
 * Formulaire d'inscription à la lettre mensuelle « Le mois de la fraude ».
 * Double inscription : l'adresse n'est active qu'après le clic dans le mail de confirmation.
 */
export function SubscribeForm({ className, defaultEmail }: { className?: string; defaultEmail?: string }) {
  const [state, action, pending] = useActionState<SubscribeState, FormData>(subscribeNewsletter, null);
  const input = useRef<HTMLInputElement>(null);
  const failed = state?.ok === false;

  // Erreur : le focus revient sur le champ, relié à son message
  useEffect(() => {
    if (failed) input.current?.focus();
  }, [failed, state]);

  if (state?.ok) {
    return (
      <div role="status" className={cn("flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-950", className)}>
        <MailCheck aria-hidden className="mt-0.5 h-5 w-5 shrink-0" />
        <div>
          <p className="font-semibold">Presque fini : vérifiez votre boîte mail</p>
          <p className="mt-1 text-sm text-emerald-900">
            Cliquez sur le lien reçu pour confirmer, sous 48 heures. Sans confirmation, vous ne recevrez rien.
          </p>
          {state.demoUrl && (
            <p className="mt-2 text-sm text-slate-700">
              <span className="font-medium">Démonstration</span> : <a href={state.demoUrl} className="font-medium text-brand-800 underline">ouvrir le lien de confirmation</a>
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <form action={action} className={cn("space-y-2", className)} noValidate>
      <div className="relative flex flex-col gap-2 sm:flex-row">
        <label htmlFor="newsletter-email" className="sr-only">Votre adresse mail</label>
        <div className="relative flex-1">
          <Mail aria-hidden className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <Input
            ref={input}
            id="newsletter-email"
            name="email"
            type="email"
            required
            autoComplete="email"
            inputMode="email"
            maxLength={254}
            defaultValue={defaultEmail}
            placeholder="vous@entreprise.fr"
            aria-invalid={failed || undefined}
            aria-describedby={failed ? "newsletter-error newsletter-help" : "newsletter-help"}
            className="h-11 pl-9"
          />
        </div>
        <Button type="submit" disabled={pending} className="h-11 shrink-0">
          {pending ? "Envoi…" : "M'abonner"}
        </Button>
      </div>
      {failed && (
        <p id="newsletter-error" role="alert" className="flex items-start gap-1.5 text-sm text-red-700">
          <AlertTriangle aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />{state.error}
        </p>
      )}
      <p id="newsletter-help" className="text-sm text-slate-600">
        1 mail par mois. Un lien de confirmation vous sera envoyé. Désinscription en un clic.{" "}
        <Link href="/confidentialite#lettre" className="font-medium text-brand-800 underline underline-offset-2">Vos données</Link>
      </p>
    </form>
  );
}
