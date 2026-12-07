import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { UnsubscribeForm } from "../token-forms";

export const metadata: Metadata = { title: "Désinscription", robots: { index: false } };

/**
 * DÉSINSCRIPTION : `/newsletter/desabonnement?t=<jeton>` (lien présent dans chaque mail).
 * Un clic sur « Me désinscrire » (POST) : ouvrir le lien seul ne désinscrit pas (antivirus, aperçus).
 * Pour l'en-tête List-Unsubscribe-Post (RFC 8058), prévoir une route POST dédiée au moment de l'envoi.
 * La page ne révèle jamais l'adresse concernée.
 */
export default async function UnsubscribePage({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t } = await searchParams;
  const token = typeof t === "string" && /^[A-Za-z0-9_-]{16,64}$/.test(t) ? t : null;

  return (
    <div className="min-h-screen bg-surface-2/60">
      <header className="border-b bg-white">
        <div className="mx-auto max-w-xl px-4 py-4 sm:px-6"><Logo /></div>
      </header>
      <main className="mx-auto max-w-xl px-4 py-10 sm:px-6">
        <section className="rounded-xl border bg-white p-6 text-center">
          <h1 className="text-xl font-semibold text-slate-900">Désinscription</h1>
          {token ? (
            <UnsubscribeForm token={token} />
          ) : (
            <p className="mt-2 text-slate-700">Lien invalide. Utilisez le lien de désinscription présent en bas du dernier mail reçu.</p>
          )}
          <Link href="/newsletter" className="mt-6 inline-flex h-10 items-center text-sm font-medium text-brand-800 underline underline-offset-2">
            Retour à la page de la lettre
          </Link>
        </section>
      </main>
    </div>
  );
}
