import type { Metadata } from "next";
import Link from "next/link";
import { logout } from "@/app/(auth)/actions";
import { AppealBlock } from "@/components/moderation/appeal-block";

export const metadata: Metadata = { title: "Accès suspendu", robots: { index: false } };

/**
 * Accès fermé par l'équipe Sentinelle (sanction « banned ») : getSession() redirige ici.
 * Page publique (src/proxy.ts) pour éviter toute boucle de redirection ; aucune donnée de l'entreprise affichée.
 */
export const dynamic = "force-dynamic";

export default function AccountSuspended() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f5f7fb] px-4 py-16">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm sm:p-10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/sentinelle-mark.svg" alt="" width={42} height={48} className="mx-auto" />
        <h1 className="mt-6 text-2xl font-bold text-[#0d2556]">L&apos;accès de votre entreprise est suspendu</h1>
        <p className="mt-3 text-slate-600">
          L&apos;équipe Sentinelle a fermé l&apos;accès de votre entreprise à la console et à l&apos;API. Vos données ne sont pas supprimées.
        </p>
        <p className="mt-3 text-slate-600">
          Pour connaître le motif ou contester cette décision, faites appel ci-dessous ou répondez au mail que vous avez reçu de l&apos;équipe Sentinelle.
        </p>
        <AppealBlock />
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <form action={logout}>
            <button
              type="submit"
              className="inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-[#1a56cf] px-5 font-semibold text-white hover:bg-[#1647ad] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#1a56cf]"
            >
              Se déconnecter
            </button>
          </form>
          <Link
            href="/site"
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-5 font-semibold text-[#0d2556] hover:bg-slate-50 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#1a56cf]"
          >
            Aller sur le site
          </Link>
        </div>
      </div>
    </main>
  );
}
