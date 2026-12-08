import type { Metadata } from "next";
import Link from "next/link";
import { AppealBlock } from "@/components/moderation/appeal-block";

export const metadata: Metadata = { title: "Action impossible pour l'instant", robots: { index: false } };

/**
 * Une action d'écriture a été refusée : entreprise suspendue par l'équipe Sentinelle, ou service en lecture seule
 * (maintenance). requirePermission() redirige ici au lieu de lever une erreur (qui s'afficherait comme une panne).
 */
export default async function ReadOnlyNotice({ searchParams }: { searchParams: Promise<{ motif?: string }> }) {
  const { motif } = await searchParams;
  const maintenance = motif === "maintenance";
  return (
    <div className="mx-auto max-w-xl py-10">
      <h1 className="text-2xl font-semibold text-slate-900">
        {maintenance ? "Sentinelle est en maintenance" : "Votre espace est en lecture seule"}
      </h1>
      <p className="mt-3 leading-relaxed text-slate-700">
        {maintenance
          ? "Pendant une courte maintenance, vous pouvez tout consulter mais pas modifier. Réessayez un peu plus tard : rien de ce que vous aviez déjà enregistré n'est perdu."
          : "L'équipe Sentinelle a suspendu les modifications pour votre entreprise. Vous pouvez toujours consulter vos alertes et vos données. Le motif est indiqué dans le bandeau en haut de la console ; pour le contester, faites appel ci-dessous."}
      </p>
      {!maintenance && <AppealBlock />}
      <Link href="/" className="mt-6 inline-flex min-h-11 items-center rounded-lg bg-brand-700 px-5 font-semibold text-white hover:bg-brand-800">
        Revenir à l&apos;accueil
      </Link>
    </div>
  );
}
