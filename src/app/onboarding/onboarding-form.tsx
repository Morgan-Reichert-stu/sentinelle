"use client";

import { useActionState } from "react";
import { createOrganization } from "@/app/(auth)/actions";
import { Button, Field, FormError, Input } from "@/components/ui";

export function OnboardingForm({ defaultName }: { defaultName: string }) {
  const [state, action, pending] = useActionState(createOrganization, undefined);
  return (
    <form action={action} className="space-y-4">
      <Field label="Votre nom" name="fullName">
        <Input id="fullName" name="fullName" defaultValue={defaultName} required />
      </Field>
      <Field label="Nom de l'entreprise" name="companyName">
        <Input id="companyName" name="companyName" required />
      </Field>
      <FormError message={state?.error} />
      <Button type="submit" className="w-full" disabled={pending}>{pending ? "Création…" : "Créer l'entreprise"}</Button>
    </form>
  );
}
