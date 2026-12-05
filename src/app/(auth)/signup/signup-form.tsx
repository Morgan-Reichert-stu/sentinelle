"use client";

import { useActionState } from "react";
import Link from "next/link";
import { signup } from "../actions";
import { Button, Field, FormError, Input } from "@/components/ui";

export function SignupForm({ invite, defaults }: { invite?: string; defaults?: { companyName: string; email: string; siren: string } }) {
  const [state, action, pending] = useActionState(signup, undefined);
  return (
    <form action={action} className="space-y-4">
      {invite && <input type="hidden" name="invite" value={invite} />}
      <Field label="Votre nom" name="fullName">
        <Input id="fullName" name="fullName" required autoComplete="name" placeholder="Camille Martin" />
      </Field>
      <Field label="Nom de l'entreprise" name="companyName">
        <Input id="companyName" name="companyName" required autoComplete="organization" placeholder="Martin Industries" defaultValue={defaults?.companyName} />
      </Field>
      {invite && (
        <Field label="SIREN" name="siren">
          <Input id="siren" name="siren" inputMode="numeric" placeholder="9 chiffres" defaultValue={defaults?.siren} />
        </Field>
      )}
      <Field label="Email professionnel" name="email">
        <Input id="email" name="email" type="email" required autoComplete="email" placeholder="camille@martin-industries.fr" defaultValue={defaults?.email} />
      </Field>
      <Field label="Mot de passe" name="password">
        <Input id="password" name="password" type="password" required autoComplete="new-password" minLength={12} />
        <p className="mt-1 text-xs text-slate-500">12 caractères minimum, avec une majuscule et un chiffre.</p>
      </Field>
      <FormError message={state?.error} />
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Création…" : invite ? "Créer ma page et rejoindre le réseau" : "Créer mon espace"}
      </Button>
      <p className="text-center text-sm text-slate-500">
        Déjà un compte ?{" "}
        <Link href="/login" className="font-medium text-brand-600 hover:underline">Se connecter</Link>
      </p>
    </form>
  );
}
