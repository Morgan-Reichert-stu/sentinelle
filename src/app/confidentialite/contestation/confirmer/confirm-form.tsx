"use client";

import { useActionState } from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { Button, FormError } from "@/components/ui";
import { confirmDispute, type ConfirmState } from "../actions";

export function ConfirmDisputeForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState<ConfirmState, FormData>(confirmDispute, undefined);
  if (state?.ok) {
    return (
      <div role="status" className="mt-3">
        <p className="flex items-center gap-2 font-medium text-emerald-800"><CheckCircle2 aria-hidden className="h-5 w-5" /> Demande confirmée</p>
        <p className="mt-2 text-slate-700">
          Nous allons l&apos;examiner et vous répondre par mail, sous un mois au plus. Nous pourrons vous demander une
          preuve que la valeur contestée vous concerne.
        </p>
        <p className="mt-4"><Link href="/confidentialite" className="font-medium text-brand-800 underline">Lire la politique de confidentialité</Link></p>
      </div>
    );
  }
  return (
    <form action={action} className="mt-3 space-y-4">
      <p className="text-slate-700">Cliquez pour confirmer que vous êtes bien à l&apos;origine de cette demande de contestation.</p>
      <input type="hidden" name="t" value={token} />
      <FormError message={state?.error} />
      <Button type="submit" disabled={pending} className="h-11">{pending ? "Confirmation…" : "Je confirme ma demande"}</Button>
    </form>
  );
}
