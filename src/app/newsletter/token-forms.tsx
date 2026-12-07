"use client";

import { useActionState, type ReactNode } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button, FormError } from "@/components/ui";
import { confirmNewsletter, unsubscribeNewsletter, type ConfirmState } from "./actions";

/**
 * Bouton qui agit sur un jeton reçu par mail (confirmation, désinscription).
 * Toujours un clic : un logiciel qui ouvre les liens d'un mail pour les analyser ne déclenche rien.
 */
function TokenForm({ token, run, intro, button, pendingLabel, done }: { token: string; run: (s: ConfirmState, f: FormData) => Promise<ConfirmState>; intro: ReactNode; button: string; pendingLabel: string; done: { title: string; text: ReactNode } }) {
  const [state, action, pending] = useActionState<ConfirmState, FormData>(run, undefined);
  if (state?.ok) {
    return (
      <div role="status" className="mt-3">
        <p className="flex items-center justify-center gap-2 font-medium text-emerald-800"><CheckCircle2 aria-hidden className="h-5 w-5" /> {done.title}</p>
        <p className="mt-2 text-slate-700">{done.text}</p>
      </div>
    );
  }
  return (
    <form action={action} className="mt-3 space-y-4">
      <p className="text-slate-700">{intro}</p>
      <input type="hidden" name="t" value={token} />
      <FormError message={state?.error} />
      <Button type="submit" disabled={pending} className="h-11">{pending ? pendingLabel : button}</Button>
    </form>
  );
}

export function ConfirmNewsletterForm({ token }: { token: string }) {
  return (
    <TokenForm
      token={token}
      run={confirmNewsletter}
      intro="Cliquez pour confirmer votre inscription à « Le mois de la fraude »."
      button="Je confirme mon inscription"
      pendingLabel="Confirmation…"
      done={{ title: "Inscription confirmée", text: "Vous recevrez le prochain numéro dès que l'envoi mensuel sera en service. Chaque numéro contiendra un lien de désinscription." }}
    />
  );
}

export function UnsubscribeForm({ token }: { token: string }) {
  return (
    <TokenForm
      token={token}
      run={unsubscribeNewsletter}
      intro="Cliquez pour ne plus recevoir « Le mois de la fraude »."
      button="Me désinscrire"
      pendingLabel="Désinscription…"
      done={{ title: "Vous êtes désinscrit(e)", text: "Vous ne recevrez plus la lettre. Pour vous réabonner, inscrivez-vous de nouveau : un lien de confirmation vous sera envoyé." }}
    />
  );
}
