import type { Metadata } from "next";
import { BadgeCheck, XCircle } from "lucide-react";
import { clientInvitation } from "@/core/partners/enrolment";
import { PARTNER_KINDS } from "@/core/partners/portfolio";
import { OnboardingShell } from "@/components/onboarding/shell";
import { ActivateForm } from "./activate-form";

export const metadata: Metadata = { title: "Activer mon espace", robots: { index: false, follow: false }, referrer: "no-referrer" };

/** Lien envoyé par le partenaire agréé (banque, cabinet, assureur) : le client active son espace, déjà certifié. */
export default async function ClientActivationPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const inv = await clientInvitation(token);

  if (!inv || inv === "expired") {
    return (
      <OnboardingShell>
        <div className="rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-slate-200">
          <XCircle aria-hidden className="mx-auto mb-3 h-10 w-10 text-slate-400" />
          <h1 className="text-xl font-semibold">{inv === "expired" ? "Ce lien a expiré" : "Invitation invalide ou déjà utilisée"}</h1>
          <p className="mt-2 text-sm text-slate-600">
            {inv === "expired"
              ? "Demandez à votre banque, votre cabinet ou votre assureur de vous renvoyer l'invitation depuis son espace Sentinelle."
              : "Si vous avez déjà activé votre espace, connectez-vous avec votre adresse professionnelle."}
          </p>
          <a href="/login" className="mt-5 inline-block text-sm font-medium text-brand-700 hover:underline">Se connecter</a>
        </div>
      </OnboardingShell>
    );
  }

  const K = PARTNER_KINDS[inv.partnerKind];
  const attested = [
    inv.attestClient && `${inv.companyName} est cliente de ${inv.partnerName}`,
    inv.attestDirector && "l'identité du dirigeant a été vérifiée",
    inv.iban && `l'IBAN du compte professionnel (${inv.iban})`,
  ].filter(Boolean) as string[];

  return (
    <OnboardingShell>
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">Activez l&apos;espace de {inv.companyName}</h1>
      <p className="mb-6 mt-2 max-w-2xl text-base text-slate-600">
        {inv.partnerName} ({K.label.toLowerCase()}) a inscrit votre entreprise sur Sentinelle. C&apos;est gratuit pour vous&nbsp;: Sentinelle repère
        les faux RIB, les faux patrons et les faux fournisseurs avant le virement.
      </p>
      <section aria-labelledby="attested" className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5">
        <h2 id="attested" className="flex items-center gap-2 font-semibold text-emerald-900"><BadgeCheck aria-hidden className="h-5 w-5" /> Déjà vérifié par {inv.partnerName}</h2>
        <ul className="mt-2 list-disc space-y-1 pl-6 text-sm text-emerald-900">
          {attested.map((t) => <li key={t}>{t}</li>)}
          {inv.siren && <li>SIREN {inv.siren.replace(/(\d{3})(?=\d)/g, "$1 ")}, retrouvé au registre des entreprises</li>}
        </ul>
        <p className="mt-2 text-sm text-emerald-900">Vous n&apos;avez aucune pièce à envoyer. Il vous restera à prouver votre domaine de messagerie pour obtenir le badge.</p>
      </section>
      <ActivateForm token={token} emailMasked={inv.email.replace(/^(.{1,2})[^@]*/, "$1•••")} partnerName={inv.partnerName} />
      <p className="mt-6 text-xs text-slate-500">
        Vous ne connaissez pas {inv.partnerName}&nbsp;? N&apos;activez rien et contactez directement votre conseiller, par un numéro que vous connaissez déjà.
      </p>
    </OnboardingShell>
  );
}
