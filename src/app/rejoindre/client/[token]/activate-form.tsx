"use client";

import { startTransition, useActionState, useRef, useState } from "react";
import Link from "next/link";
import { MailCheck } from "lucide-react";
import { Button, FormError, Input, cn } from "@/components/ui";
import { Captcha } from "@/components/forms/captcha";
import { HumanFields } from "@/components/forms/human-fields";
import { activateClient, sendClientCode } from "./actions";

/** Activation : la personne, le code reçu sur l'adresse choisie par le partenaire, les deux accords. */
export function ActivateForm({ token, emailMasked, partnerName }: { token: string; emailMasked: string; partnerName: string }) {
  const form = useRef<HTMLFormElement>(null);
  const [sends, setSends] = useState(0);
  const [codeState, sendCode, sending] = useActionState(sendClientCode, undefined);
  const [state, activate, activating] = useActionState(activateClient, undefined);
  const err = (f: string) => (state?.field === f ? state.error : undefined);

  return (
    <form
      ref={form}
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => activate(fd));
      }}
      className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
      noValidate
    >
      <input type="hidden" name="token" value={token} />
      <HumanFields formId="client-code" />
      <div className="grid gap-4 sm:grid-cols-3">
        <Field name="firstName" label="Prénom" autoComplete="given-name" error={err("firstName")} />
        <Field name="lastName" label="Nom" autoComplete="family-name" error={err("lastName")} />
        <Field name="jobTitle" label="Fonction" autoComplete="organization-title" error={err("jobTitle")} />
      </div>

      <div>
        <p className="text-sm font-medium text-slate-700">Votre adresse : {emailMasked}</p>
        <p className="text-xs text-slate-500">C&apos;est l&apos;adresse que {partnerName} nous a donnée. Le code part uniquement vers elle.</p>
        <Button
          type="button"
          variant="secondary"
          className="mt-2"
          disabled={sending}
          onClick={() => {
            if (!form.current) return;
            const fd = new FormData(form.current);
            setSends((n) => n + 1);
            startTransition(() => sendCode(fd));
          }}
        >
          <MailCheck aria-hidden className="h-4 w-4" /> {sending ? "Envoi…" : codeState?.sent ? "Renvoyer le code" : "Recevoir mon code"}
        </Button>
        <p role={codeState?.error ? "alert" : "status"} className={cn("mt-1.5 text-xs", codeState?.error ? "text-red-700" : "text-emerald-800")}>
          {codeState?.error ?? (codeState?.sent ? "Code envoyé. Il est valable 10 minutes." : "")}
        </p>
        <Captcha resetKey={sends} />
      </div>

      <div>
        <label htmlFor="code" className="mb-1.5 block text-sm font-medium text-slate-700">Code à 6 chiffres reçu par mail</label>
        <Input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} required placeholder="••••••" aria-invalid={!!err("code") || undefined} aria-describedby="code-msg" className="h-12 max-w-48 text-center font-mono text-xl tracking-[0.4em]" />
        {err("code") && <p id="code-msg" role="alert" className="mt-1.5 text-xs text-red-700">{err("code")}</p>}
      </div>

      <label className="flex items-start gap-2.5 rounded-xl bg-slate-50 p-3 text-sm text-slate-700 ring-1 ring-slate-200">
        <input type="checkbox" name="terms" required className="mt-0.5 h-4 w-4 accent-brand-600" aria-invalid={!!err("terms") || undefined} />
        <span>J&apos;accepte les <Link href="/conditions" target="_blank" className="text-brand-700 underline underline-offset-2">conditions d&apos;utilisation</Link> de Sentinelle.</span>
      </label>
      <label className="flex items-start gap-2.5 rounded-xl bg-slate-50 p-3 text-sm text-slate-700 ring-1 ring-slate-200">
        <input type="checkbox" name="partnerAccess" required className="mt-0.5 h-4 w-4 accent-brand-600" aria-invalid={!!err("partnerAccess") || undefined} />
        <span>
          J&apos;accepte que {partnerName} voie le niveau de protection de mon entreprise (niveau de certification, nombre d&apos;alertes, score).
          Jamais nos mails, nos IBAN ni nos montants. Je peux retirer cet accès à tout moment dans « Mon entreprise ».
        </span>
      </label>
      {(err("terms") || err("partnerAccess")) && <p role="alert" className="text-xs text-red-700">{err("terms") ?? err("partnerAccess")}</p>}
      {state?.error && !state.field && <FormError message={state.error} />}
      <Button type="submit" disabled={activating} className="h-11 w-full sm:w-auto">{activating ? "Activation…" : "Activer mon espace"}</Button>
    </form>
  );
}

function Field({ name, label, error, autoComplete }: { name: string; label: string; error?: string; autoComplete?: string }) {
  return (
    <div>
      <label htmlFor={name} className="mb-1.5 block text-sm font-medium text-slate-700">{label}</label>
      <Input id={name} name={name} required maxLength={120} autoComplete={autoComplete} aria-invalid={!!error || undefined} aria-describedby={error ? `${name}-msg` : undefined} />
      {error && <p id={`${name}-msg`} role="alert" className="mt-1.5 text-xs text-red-700">{error}</p>}
    </div>
  );
}
