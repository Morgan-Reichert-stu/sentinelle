"use client";

import { useActionState } from "react";
import { CheckCircle2, Loader2, ShieldAlert } from "lucide-react";
import { Button, FormError } from "@/components/ui";
import { answer } from "./actions";

export function DelegationAnswerForm({ token, requester, company }: { token: string; requester: string; company: string }) {
  const [state, action, pending] = useActionState(answer, undefined);
  if (state?.done === "accept") {
    return (
      <div role="status" className="flex items-start gap-3 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900">
        <CheckCircle2 aria-hidden className="mt-0.5 h-5 w-5 shrink-0" />
        <p>Merci. {requester} peut maintenant agir pour {company} sur Sentinelle. Vous pouvez fermer cette page.</p>
      </div>
    );
  }
  if (state?.done === "refuse") {
    return (
      <div role="status" className="flex items-start gap-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
        <ShieldAlert aria-hidden className="mt-0.5 h-5 w-5 shrink-0" />
        <p>C&apos;est noté : l&apos;accès reste bloqué et la demande est signalée. Si quelqu&apos;un se fait passer pour votre entreprise, prévenez votre banque et vos partenaires.</p>
      </div>
    );
  }
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="token" value={token} />
      <Button type="submit" name="answer" value="accept" className="h-11 w-full" disabled={pending}>
        {pending ? <Loader2 aria-hidden className="h-4 w-4 animate-spin" /> : null} Je confirme : {requester} agit pour moi
      </Button>
      <Button type="submit" name="answer" value="refuse" variant="secondary" className="h-11 w-full" disabled={pending}>
        Je ne connais pas cette demande
      </Button>
      <FormError message={state?.error} />
    </form>
  );
}
