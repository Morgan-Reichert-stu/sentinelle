"use client";

import { useActionState } from "react";
import Link from "next/link";
import { login } from "../actions";
import { Button, Field, FormError, Input } from "@/components/ui";

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next ?? "/"} />
      <Field label="Email professionnel" name="email">
        <Input id="email" name="email" type="email" autoComplete="email" required placeholder="vous@entreprise.fr" />
      </Field>
      <Field label="Mot de passe" name="password">
        <Input id="password" name="password" type="password" autoComplete="current-password" required />
      </Field>
      <FormError message={state?.error} />
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Connexion…" : "Se connecter"}
      </Button>
      <p className="text-center text-sm text-slate-500">
        Pas encore de compte ?{" "}
        <Link href="/signup" className="font-medium text-brand-600 hover:underline">Créer mon entreprise</Link>
      </p>
    </form>
  );
}
