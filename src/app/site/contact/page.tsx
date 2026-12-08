import type { Metadata } from "next";
import Link from "next/link";
import { SiteShell } from "@/components/site/site-shell";
import { OnDutyBox } from "@/components/support/on-duty";
import { onDutyNow } from "@/core/support/tickets";
import { ContactForm } from "./contact-form";

export const metadata: Metadata = {
  title: "Contacter l'équipe Sentinelle",
  description: "Une question sur Sentinelle, une demande de partenariat ou un problème : écrivez à l'équipe, nous vous répondons par mail.",
};

// Présence de l'équipe rafraîchie chaque minute
export const revalidate = 60;

/** Contact public : formulaire → ticket d'assistance « contact ». Aucune donnée fictive : la présence affichée est réelle. */
export default async function ContactPage() {
  const duty = await onDutyNow();
  return (
    <SiteShell>
      <section className="border-b border-brand-100 bg-brand-50">
        <div className="mx-auto max-w-4xl px-6 pb-10 pt-16 sm:pt-20">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">Contacter l&apos;équipe Sentinelle</h1>
          <p className="mt-3 max-w-2xl text-lg leading-relaxed text-slate-700">
            Une question sur Sentinelle, un partenariat, un problème&nbsp;: écrivez-nous, une personne de l&apos;équipe vous répond par mail.
          </p>
        </div>
      </section>
      <section className="mx-auto grid max-w-4xl gap-8 px-6 py-10 sm:py-14 lg:grid-cols-[minmax(0,1fr)_16rem]">
        <div>
          <ContactForm />
        </div>
        <aside className="space-y-4 text-sm text-slate-700">
          <OnDutyBox duty={duty} />
          <div className="rounded-xl border border-red-200 bg-red-50 p-4">
            <h2 className="font-semibold text-red-900">Vous venez de payer un fraudeur&nbsp;?</h2>
            <p className="mt-1 text-red-900">Appelez tout de suite votre banque pour demander le rappel du virement, puis déposez plainte. Chaque heure compte.</p>
          </div>
          <p>
            Déjà client&nbsp;? Écrivez plutôt depuis votre console, rubrique <Link href="/support" className="font-medium text-brand-700 underline underline-offset-2">Aide et support</Link>&nbsp;: vous suivez la réponse au même endroit.
          </p>
        </aside>
      </section>
    </SiteShell>
  );
}
