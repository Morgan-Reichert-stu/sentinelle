import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/logo";
import { createClient } from "@/lib/supabase/server";
import { needsTermsAcceptance } from "../acceptance";
import { TERMS_DATE_LABEL, TERMS_VERSION } from "../version";
import { AcceptTermsForm } from "./accept-form";

export const metadata: Metadata = { title: "Accepter les conditions", robots: { index: false } };

/**
 * ACCEPTATION D'UNE NOUVELLE VERSION DES CONDITIONS (ou preuve manquante à l'inscription).
 * La console y renvoie quand needsTermsAcceptance() est vrai. Rien n'est supposé accepté.
 */
export default async function AcceptTermsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/conditions/accepter");
  const pending = await needsTermsAcceptance(user.id);

  return (
    <div className="min-h-screen bg-surface-2/60">
      <header className="border-b bg-white">
        <div className="mx-auto max-w-xl px-4 py-4 sm:px-6"><Logo /></div>
      </header>
      <main className="mx-auto max-w-xl px-4 py-10 sm:px-6">
        <section className="rounded-xl border bg-white p-6">
          <h1 className="text-xl font-semibold text-slate-900">Conditions d&apos;utilisation</h1>
          {pending ? (
            <>
              <p className="mt-2 text-slate-700">
                Les conditions d&apos;utilisation ont été mises à jour le {TERMS_DATE_LABEL}, ou votre acceptation n&apos;a pas
                été enregistrée. Lisez-les, puis acceptez-les pour continuer.
              </p>
              <p className="mt-3">
                <Link href="/conditions" target="_blank" className="font-medium text-brand-800 underline underline-offset-2">
                  Lire les conditions d&apos;utilisation<span className="sr-only"> (s&apos;ouvre dans un nouvel onglet)</span>
                </Link>
              </p>
              <p className="mt-3 text-sm text-slate-600">
                Vous ne les acceptez pas ? Vous pouvez fermer l&apos;espace de l&apos;entreprise en écrivant au contact des{" "}
                <Link href="/mentions-legales" className="font-medium text-brand-800 underline underline-offset-2">mentions légales</Link>.
              </p>
              <AcceptTermsForm version={TERMS_VERSION} dateLabel={TERMS_DATE_LABEL} />
            </>
          ) : (
            <>
              <p className="mt-2 text-slate-700">Vous avez déjà accepté la version en vigueur (version du {TERMS_DATE_LABEL}).</p>
              <Link href="/" className="mt-4 inline-flex h-10 items-center text-sm font-medium text-brand-800 underline underline-offset-2">
                Retour à la console
              </Link>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
