"use client";

import { startTransition, useActionState, useRef, useState } from "react";
import Link from "next/link";
import { Calculator, Landmark, MailCheck, Umbrella } from "lucide-react";
import { Button, FormError, Input, cn } from "@/components/ui";
import { EmailTypoHint } from "@/components/forms/smart-inputs";
import { Captcha } from "@/components/forms/captcha";
import { HumanFields } from "@/components/forms/human-fields";
import { applyAsPartner, sendPartnerCode } from "../actions";
import { CompanyField } from "../company-field";

const KINDS = [
  { id: "accountant", icon: Calculator, title: "Cabinet d'expertise comptable", registry: "N° d'inscription au tableau de l'Ordre des experts-comptables" },
  { id: "insurer", icon: Umbrella, title: "Assureur ou courtier", registry: "N° d'immatriculation ORIAS" },
  { id: "bank", icon: Landmark, title: "Banque", registry: "Code d'établissement agréé par l'ACPR (REGAFI)" },
] as const;
type Kind = (typeof KINDS)[number]["id"];

/**
 * Candidature d'un partenaire : l'organisme (SIREN), son type et son numéro au registre officiel,
 * la personne (nom, fonction), son adresse professionnelle prouvée par un code à 6 chiffres, l'accord.
 */
export function PartnerForm() {
  const form = useRef<HTMLFormElement>(null);
  const [kind, setKind] = useState<Kind>("accountant");
  const [email, setEmail] = useState("");
  const [sends, setSends] = useState(0);
  const [codeState, sendCode, sending] = useActionState(sendPartnerCode, undefined);
  const [state, apply, applying] = useActionState(applyAsPartner, undefined);
  const err = (f: string) => (state?.field === f ? state.error : codeState?.field === f ? codeState.error : undefined);
  const K = KINDS.find((k) => k.id === kind)!;

  const requestCode = () => {
    if (!form.current) return;
    const fd = new FormData(form.current);
    setSends((n) => n + 1);
    startTransition(() => sendCode(fd));
  };

  return (
    <form
      ref={form}
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => apply(fd));
      }}
      className="space-y-6"
      noValidate
    >
      <HumanFields formId="partner-code" />

      <fieldset className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <legend className="px-1 text-lg font-semibold text-slate-900">Votre organisme</legend>
        <div role="radiogroup" aria-label="Type d'organisme" className="grid gap-2 sm:grid-cols-3">
          {KINDS.map((k) => (
            <label key={k.id} className={cn("flex cursor-pointer items-center gap-2 rounded-xl border p-3 text-sm", kind === k.id ? "border-brand-500 bg-brand-50 ring-1 ring-brand-500" : "border-slate-200 hover:bg-slate-50")}>
              <input type="radio" name="kind" value={k.id} checked={kind === k.id} onChange={() => setKind(k.id)} className="accent-brand-600" />
              <k.icon aria-hidden className="h-4 w-4 text-brand-700" /> {k.title}
            </label>
          ))}
        </div>
        <CompanyField label="Organisme (nom ou SIREN)" error={err("siren")} />
        <div>
          <label htmlFor="registration" className="mb-1.5 block text-sm font-medium text-slate-700">{K.registry}</label>
          <Input id="registration" name="registration" required maxLength={60} autoComplete="off" aria-invalid={!!err("registration") || undefined} aria-describedby="registration-msg" className="font-mono" />
          <p id="registration-msg" role={err("registration") ? "alert" : undefined} className={cn("mt-1.5 text-xs", err("registration") ? "text-red-700" : "text-slate-500")}>
            {err("registration") ?? "L'équipe Sentinelle le vérifie à la main sur le registre officiel public avant de vous agréer."}
          </p>
        </div>
      </fieldset>

      <fieldset className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <legend className="px-1 text-lg font-semibold text-slate-900">Vous</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField name="firstName" label="Prénom" autoComplete="given-name" error={err("firstName")} />
          <TextField name="lastName" label="Nom" autoComplete="family-name" error={err("lastName")} />
        </div>
        <TextField name="role" label="Fonction" placeholder="Associé(e), directeur(trice) d'agence, responsable partenariats…" autoComplete="organization-title" error={err("role")} />
        <div>
          <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-slate-700">Adresse mail professionnelle</label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input id="email" name="email" type="text" inputMode="email" autoCapitalize="none" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="prenom@votre-organisme.fr" aria-invalid={!!err("email") || undefined} aria-describedby="email-msg" />
            <Button type="button" variant="secondary" onClick={requestCode} disabled={sending || !email} className="shrink-0">
              <MailCheck aria-hidden className="h-4 w-4" /> {sending ? "Envoi…" : codeState?.sent ? "Renvoyer le code" : "Recevoir le code"}
            </Button>
          </div>
          <EmailTypoHint value={email} onFix={setEmail} />
          <p id="email-msg" role={err("email") || (codeState?.error && !codeState.field) ? "alert" : undefined} className={cn("mt-1.5 text-xs", err("email") || (codeState?.error && !codeState.field) ? "text-red-700" : codeState?.sent ? "text-emerald-800" : "text-slate-500")}>
            {err("email") ?? (codeState?.error && !codeState.field ? codeState.error : codeState?.sent ? `Code envoyé à ${email}. Il est valable 10 minutes.` : "Un code à 6 chiffres prouve que l'adresse est la vôtre. Les messageries personnelles sont refusées.")}
          </p>
        </div>
        <Captcha resetKey={sends} />
      </fieldset>

      <fieldset className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <legend className="px-1 text-lg font-semibold text-slate-900">Confirmation</legend>
        <div>
          <label htmlFor="code" className="mb-1.5 block text-sm font-medium text-slate-700">Code à 6 chiffres reçu par mail</label>
          <Input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} required placeholder="••••••" aria-invalid={!!err("code") || undefined} aria-describedby="code-msg" className="h-12 max-w-48 text-center font-mono text-xl tracking-[0.4em]" />
          {err("code") && <p id="code-msg" role="alert" className="mt-1.5 text-xs text-red-700">{err("code")}</p>}
        </div>
        <label className="flex items-start gap-2.5 rounded-xl bg-slate-50 p-3 text-sm text-slate-700 ring-1 ring-slate-200">
          <input type="checkbox" name="consent" required className="mt-0.5 h-4 w-4 accent-brand-600" aria-invalid={!!err("consent") || undefined} />
          <span>
            J&apos;accepte les <Link href="/conditions" target="_blank" className="text-brand-700 underline underline-offset-2">conditions d&apos;utilisation</Link> et je confirme être habilité(e) à engager mon organisme.
          </span>
        </label>
        {err("consent") && <p role="alert" className="text-xs text-red-700">{err("consent")}</p>}
        {state?.error && !state.field && <FormError message={state.error} />}
        <Button type="submit" disabled={applying} className="h-11 w-full sm:w-auto">{applying ? "Envoi…" : "Envoyer ma candidature"}</Button>
      </fieldset>
    </form>
  );
}

function TextField({ name, label, error, placeholder, autoComplete }: { name: string; label: string; error?: string; placeholder?: string; autoComplete?: string }) {
  return (
    <div>
      <label htmlFor={name} className="mb-1.5 block text-sm font-medium text-slate-700">{label}</label>
      <Input id={name} name={name} required maxLength={120} placeholder={placeholder} autoComplete={autoComplete} aria-invalid={!!error || undefined} aria-describedby={error ? `${name}-msg` : undefined} />
      {error && <p id={`${name}-msg`} role="alert" className="mt-1.5 text-xs text-red-700">{error}</p>}
    </div>
  );
}
