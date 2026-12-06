import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, Info } from "lucide-react";
import { unsubscribe } from "@/core/newsletter/newsletter";
import { Logo } from "@/components/logo";

export const metadata: Metadata = { title: "Désinscription", robots: { index: false } };

/**
 * DÉSINSCRIPTION EN UN CLIC (publique) : `/newsletter/desabonnement?t=<jeton>`.
 * Le jeton figure dans chaque mail ; la page ne révèle jamais l'adresse concernée.
 */
export default async function UnsubscribePage({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t } = await searchParams;
  const done = typeof t === "string" && (await unsubscribe(t));

  return (
    <div className="min-h-screen bg-surface-2/60">
      <header className="border-b bg-white">
        <div className="mx-auto max-w-xl px-4 py-4 sm:px-6"><Logo /></div>
      </header>
      <main className="mx-auto max-w-xl px-4 py-10 sm:px-6">
        <section className="rounded-2xl border bg-white p-6 text-center">
          {done ? (
            <>
              <CheckCircle2 className="mx-auto h-10 w-10 text-green-600" />
              <h1 className="mt-3 text-xl font-semibold text-slate-900">Vous êtes désinscrit(e)</h1>
              <p className="mt-2 text-sm text-slate-600">Vous ne recevrez plus « Le mois de la fraude ». Vous pouvez vous réabonner à tout moment.</p>
            </>
          ) : (
            <>
              <Info className="mx-auto h-10 w-10 text-slate-400" />
              <h1 className="mt-3 text-xl font-semibold text-slate-900">Lien invalide ou expiré</h1>
              <p className="mt-2 text-sm text-slate-600">Utilisez le lien de désinscription présent en bas du dernier mail reçu.</p>
            </>
          )}
          <Link href="/newsletter" className="mt-6 inline-flex h-10 items-center rounded-full bg-brand-600 px-5 text-sm font-medium text-white hover:bg-brand-700">
            Voir le numéro du mois
          </Link>
        </section>
      </main>
    </div>
  );
}
