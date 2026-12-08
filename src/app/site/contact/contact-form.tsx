"use client";

import { useActionState, useEffect, useId, useRef } from "react";
import { HumanFields } from "@/components/forms/human-fields";
import { submitContact } from "./actions";

const field = "w-full rounded-md border border-slate-300 bg-white px-3 text-base text-slate-900 focus-visible:border-brand-600 focus-visible:outline-3 focus-visible:outline-brand-600/30";

export function ContactForm() {
  const [state, action, pending] = useActionState(submitContact, undefined);
  const form = useRef<HTMLFormElement>(null);
  const id = useId();
  useEffect(() => {
    if (state?.ok) form.current?.reset();
  }, [state]);
  return (
    <form ref={form} action={action} className="relative space-y-4" noValidate={false}>
      <HumanFields formId="contact" />
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${id}-name`} className="mb-1.5 block text-sm font-medium text-slate-900">Votre nom</label>
          <input id={`${id}-name`} name="name" required minLength={2} maxLength={120} autoComplete="name" className={`${field} h-11`} />
        </div>
        <div>
          <label htmlFor={`${id}-email`} className="mb-1.5 block text-sm font-medium text-slate-900">Votre adresse mail</label>
          <input id={`${id}-email`} name="email" type="email" required maxLength={320} autoComplete="email" className={`${field} h-11`} aria-describedby={`${id}-email-hint`} />
          <p id={`${id}-email-hint`} className="mt-1 text-xs text-slate-500">Nous y répondrons. Elle ne sert qu&apos;à cet échange.</p>
        </div>
      </div>
      <div>
        <label htmlFor={`${id}-subject`} className="mb-1.5 block text-sm font-medium text-slate-900">Sujet</label>
        <input id={`${id}-subject`} name="subject" required minLength={3} maxLength={200} className={`${field} h-11`} />
      </div>
      <div>
        <label htmlFor={`${id}-message`} className="mb-1.5 block text-sm font-medium text-slate-900">Message</label>
        <textarea id={`${id}-message`} name="message" required minLength={10} maxLength={5000} rows={7} className={`${field} py-2`} />
      </div>
      <p className="text-xs text-slate-500">
        N&apos;indiquez ni mot de passe, ni code reçu par SMS, ni coordonnées bancaires. Votre message et votre adresse sont conservés le temps de traiter la demande
        (voir la <a href="/confidentialite" className="underline underline-offset-2">politique de confidentialité</a>).
      </p>
      <div aria-live="polite">
        {state?.error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
        {state?.ok && <p role="status" className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{state.ok}</p>}
      </div>
      <button disabled={pending} className="inline-flex min-h-11 items-center rounded-full bg-brand-600 px-6 text-sm font-semibold text-white hover:bg-brand-700 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:opacity-60">
        {pending ? "Envoi…" : "Envoyer mon message"}
      </button>
    </form>
  );
}
