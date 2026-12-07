import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { ConfirmNewsletterForm } from "../token-forms";

export const metadata: Metadata = { title: "Confirmer l'inscription", robots: { index: false } };

/** CONFIRMATION DE L'INSCRIPTION (double inscription) : `/newsletter/confirmer?t=<jeton>`. */
export default async function ConfirmNewsletterPage({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t } = await searchParams;
  const token = typeof t === "string" && /^[A-Za-z0-9_-]{16,64}$/.test(t) ? t : null;
  return (
    <div className="min-h-screen bg-surface-2/60">
      <header className="border-b bg-white">
        <div className="mx-auto max-w-xl px-4 py-4 sm:px-6"><Logo /></div>
      </header>
      <main className="mx-auto max-w-xl px-4 py-10 sm:px-6">
        <section className="rounded-xl border bg-white p-6 text-center">
          <h1 className="text-xl font-semibold text-slate-900">Le mois de la fraude</h1>
          {token ? (
            <ConfirmNewsletterForm token={token} />
          ) : (
            <p className="mt-2 text-slate-700">Ce lien est incomplet. Ouvrez le lien reçu par mail, ou inscrivez-vous de nouveau.</p>
          )}
          <Link href="/newsletter" className="mt-6 inline-flex h-10 items-center text-sm font-medium text-brand-800 underline underline-offset-2">
            Retour à la page de la lettre
          </Link>
        </section>
      </main>
    </div>
  );
}
