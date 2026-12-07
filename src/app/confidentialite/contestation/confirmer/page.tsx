import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { ConfirmDisputeForm } from "./confirm-form";

export const metadata: Metadata = { title: "Confirmer la contestation", robots: { index: false } };

/**
 * CONFIRMATION D'UNE CONTESTATION : `/confidentialite/contestation/confirmer?t=<jeton>`.
 * Ouvrir le lien ne suffit pas : il faut cliquer (un logiciel qui prévisualise les liens ne confirme rien).
 */
export default async function ConfirmDisputePage({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t } = await searchParams;
  const token = typeof t === "string" && /^[A-Za-z0-9_-]{16,64}$/.test(t) ? t : null;
  return (
    <div className="min-h-screen bg-surface-2/60">
      <header className="border-b bg-white">
        <div className="mx-auto max-w-xl px-4 py-4 sm:px-6"><Logo /></div>
      </header>
      <main className="mx-auto max-w-xl px-4 py-10 sm:px-6">
        <section className="rounded-xl border bg-white p-6">
          <h1 className="text-xl font-semibold text-slate-900">Confirmer votre demande</h1>
          {token ? (
            <ConfirmDisputeForm token={token} />
          ) : (
            <p className="mt-2 text-slate-700">
              Ce lien est incomplet. Ouvrez le lien reçu par mail, ou <Link href="/confidentialite/contestation" className="font-medium text-brand-800 underline">faites une nouvelle demande</Link>.
            </p>
          )}
        </section>
      </main>
    </div>
  );
}
