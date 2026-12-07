"use client";

import { useActionState, useEffect, useState, useTransition, type ReactNode } from "react";
import { AlertTriangle, MailCheck } from "lucide-react";
import { Button, Input, cn } from "@/components/ui";
import { Captcha } from "@/components/forms/captcha";
import { submitDispute, type DisputeState } from "./actions";

const TEXTAREA =
  "w-full min-w-0 rounded-md border border-input bg-white px-3 py-2 text-base outline-none transition-colors placeholder:text-slate-500 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-red-400 md:text-sm";

/** Formulaire public de contestation : chaque erreur est rattachée à son champ. */
export function DisputeForm() {
  const [state, action, pending] = useActionState<DisputeState, FormData>(submitDispute, undefined);
  const [sends, setSends] = useState(0);
  const [, startSubmit] = useTransition();
  // Erreur sur un champ : le focus y va, le message est lu par le lecteur d'écran
  useEffect(() => {
    if (state?.field) document.getElementById(state.field)?.focus();
  }, [state]);
  const err = (f: string) => (state?.field === f ? state.error : undefined);

  if (state?.ok) {
    return (
      <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-950">
        <p className="flex items-center gap-2 font-semibold"><MailCheck aria-hidden className="h-5 w-5" /> Vérifiez votre boîte mail</p>
        <p className="mt-2 text-sm leading-relaxed">
          Un lien de confirmation vient de partir à l&apos;adresse indiquée. Ouvrez-le sous 48 heures : votre demande ne
          sera examinée qu&apos;après cette confirmation. Pensez à regarder dans les courriers indésirables.
        </p>
        {state.demoUrl && (
          <p className="mt-3 rounded-lg bg-white p-3 text-sm text-slate-700">
            <span className="font-medium">Démonstration</span> : les adresses sont souvent fictives, voici le lien
            envoyé : <a href={state.demoUrl} className="break-all font-medium text-brand-800 underline">ouvrir le lien de confirmation</a>
          </p>
        )}
      </div>
    );
  }

  return (
    <form
      className="space-y-5"
      noValidate
      onSubmit={(e) => {
        // Envoi géré à la main : React ne vide pas le formulaire après une erreur
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        setSends((n) => n + 1);
        startSubmit(() => action(fd));
      }}
    >
      <Field id="value" label="La valeur concernée" hint="Adresse mail, domaine, IBAN, numéro de téléphone ou lien, tel qu'il a été signalé." error={err("value")}>
        <Input id="value" name="value" required maxLength={300} autoComplete="off" aria-invalid={!!err("value") || undefined} aria-describedby="value-msg" />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="name" label="Votre nom, ou celui de l'entreprise" error={err("name")}>
          <Input id="name" name="name" required maxLength={120} autoComplete="name" aria-invalid={!!err("name") || undefined} aria-describedby="name-msg" />
        </Field>
        <Field id="email" label="Votre adresse mail" hint="Pour confirmer la demande et vous répondre." error={err("email")}>
          <Input id="email" name="email" type="email" required maxLength={254} autoComplete="email" inputMode="email" aria-invalid={!!err("email") || undefined} aria-describedby="email-msg" />
        </Field>
      </div>
      <Field id="reason" label="Votre demande" hint="Pourquoi l'inscription est inexacte. Vous pourrez transmettre des justificatifs ensuite, par mail." error={err("reason")}>
        <textarea id="reason" name="reason" required rows={5} minLength={10} maxLength={2000} className={TEXTAREA} aria-invalid={!!err("reason") || undefined} aria-describedby="reason-msg" />
      </Field>

      <div>
        <label className={cn("flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm text-slate-700", err("standing") ? "border-red-300 bg-red-50/40" : "border-slate-200")}>
          <input id="standing" type="checkbox" name="standing" required className="mt-0.5 h-5 w-5 shrink-0 accent-brand-600" aria-invalid={!!err("standing") || undefined} aria-describedby="standing-msg" />
          <span>Je suis la personne concernée, ou j&apos;agis pour l&apos;entreprise concernée.</span>
        </label>
        <Msg id="standing" error={err("standing")} />
      </div>

      <Captcha resetKey={sends} />
      {state?.error && !state.field && (
        <p role="alert" className="flex items-start gap-1.5 text-sm text-red-700"><AlertTriangle aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />{state.error}</p>
      )}
      <Button type="submit" disabled={pending} className="h-11 w-full sm:w-auto">
        {pending ? "Envoi…" : "Envoyer la demande"}
      </Button>
    </form>
  );
}

function Field({ id, label, hint, error, children }: { id: string; label: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-900">{label}</label>
      {children}
      <Msg id={id} error={error} hint={hint} />
    </div>
  );
}

function Msg({ id, error, hint }: { id: string; error?: string; hint?: string }) {
  if (error) return <p id={`${id}-msg`} role="alert" className="mt-1.5 flex items-start gap-1 text-sm text-red-700"><AlertTriangle aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0" />{error}</p>;
  if (hint) return <p id={`${id}-msg`} className="mt-1.5 text-sm text-slate-600">{hint}</p>;
  return null;
}
