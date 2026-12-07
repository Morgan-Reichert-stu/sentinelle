"use client";

import { useActionState } from "react";
import { Button, FormError } from "@/components/ui";
import { acceptTerms, type AcceptState } from "./actions";

export function AcceptTermsForm({ version, dateLabel }: { version: string; dateLabel: string }) {
  const [state, action, pending] = useActionState<AcceptState, FormData>(acceptTerms, undefined);
  return (
    <form action={action} className="mt-6 space-y-4">
      <input type="hidden" name="version" value={version} />
      <label className="flex items-start gap-3 text-slate-800">
        <input type="checkbox" name="accept" required className="mt-1 h-5 w-5 shrink-0 accent-brand-700" aria-describedby={state?.error ? "accept-error" : undefined} />
        <span>J&apos;ai lu les conditions d&apos;utilisation (version du {dateLabel}) et je les accepte.</span>
      </label>
      <div id="accept-error"><FormError message={state?.error} /></div>
      <Button type="submit" disabled={pending} className="h-11">{pending ? "Enregistrement…" : "Accepter et continuer"}</Button>
    </form>
  );
}
