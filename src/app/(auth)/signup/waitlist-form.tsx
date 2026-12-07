"use client";

import { startTransition, useActionState, useState } from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { Button, FormError, Input } from "@/components/ui";
import { EmailTypoHint } from "@/components/forms/smart-inputs";
import { Captcha } from "@/components/forms/captcha";
import { HumanFields } from "@/components/forms/human-fields";
import { joinWaitlist } from "./actions";
import { CompanyField } from "./company-field";
import { PartnerHintField } from "./partner-hint-field";

/** Liste d'attente : l'entreprise, la personne à recontacter, sa banque ou son cabinet (facultatif), l'accord. */
export function WaitlistForm() {
  const [state, action, pending] = useActionState(joinWaitlist, undefined);
  const [email, setEmail] = useState("");
  const [sends, setSends] = useState(0);
  const err = (f: string) => (state?.field === f ? state.error : undefined);

  if (state?.ok) {
    return (
      <div role="status" className="flex items-start gap-3 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900 ring-1 ring-emerald-200">
        <CheckCircle2 aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
        <p>
          <span className="font-semibold">C&apos;est noté.</span> Nous vous écrirons dès que votre banque, votre cabinet ou votre assureur pourra vous inscrire.
          Vos coordonnées servent uniquement à cela et sont effacées au bout de 12 mois.
        </p>
      </div>
    );
  }

  return (
    // Envoi sans remise à zéro du formulaire : une erreur ne fait rien perdre de la saisie
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        setSends((n) => n + 1);
        startTransition(() => action(fd));
      }}
      className="space-y-4"
      noValidate
    >
      <HumanFields formId="waitlist" />
      <CompanyField label="Votre entreprise" error={err("siren")} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="contactName" className="mb-1.5 block text-sm font-medium text-slate-700">Votre prénom et nom</label>
          <Input id="contactName" name="contactName" autoComplete="name" required aria-invalid={!!err("contactName") || undefined} aria-describedby="contactName-msg" />
          {err("contactName") && <p id="contactName-msg" role="alert" className="mt-1.5 text-xs text-red-700">{err("contactName")}</p>}
        </div>
        <div>
          <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-slate-700">Adresse mail professionnelle</label>
          <Input id="email" name="email" type="text" inputMode="email" autoCapitalize="none" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="prenom@votre-entreprise.fr" aria-invalid={!!err("email") || undefined} aria-describedby="email-msg" />
          <EmailTypoHint value={email} onFix={setEmail} />
          {err("email") && <p id="email-msg" role="alert" className="mt-1.5 text-xs text-red-700">{err("email")}</p>}
        </div>
      </div>
      <PartnerHintField />
      <label className="flex items-start gap-2.5 rounded-xl bg-slate-50 p-3 text-sm text-slate-700 ring-1 ring-slate-200">
        <input type="checkbox" name="consent" required className="mt-0.5 h-4 w-4 accent-brand-600" aria-invalid={!!err("consent") || undefined} />
        <span>
          J&apos;accepte que Sentinelle garde ces informations 12 mois pour me recontacter et pour contacter le partenaire que j&apos;indique.{" "}
          <Link href="/confidentialite" className="text-brand-700 underline underline-offset-2">Confidentialité</Link>
        </span>
      </label>
      {err("consent") && <p role="alert" className="text-xs text-red-700">{err("consent")}</p>}
      {state?.error && !state.field && <FormError message={state.error} />}
      <Captcha resetKey={sends} />
      <Button type="submit" disabled={pending}>{pending ? "Envoi…" : "Être prévenu"}</Button>
    </form>
  );
}
