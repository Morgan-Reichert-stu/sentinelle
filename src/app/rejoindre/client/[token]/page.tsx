import type { Metadata } from "next";
import { BadgeCheck, Building2, XCircle } from "lucide-react";
import { clientInvitation } from "@/core/partners/enrolment";
import { PARTNER_KINDS } from "@/core/partners/portfolio";
import { OnboardingShell } from "@/components/onboarding/shell";
import { QuickActivate } from "./quick-form";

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
    inv.attestDirector && "l'identité du dirigeant",
    inv.attestClient && `que ${inv.companyName} est cliente de ${inv.partnerName}`,
    inv.iban && `le compte professionnel (${inv.iban})`,
  ].filter(Boolean) as string[];

  return (
    <OnboardingShell>
      <p className="text-sm font-medium text-brand-700">{inv.partnerName} vous protège · gratuit, sans engagement</p>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">C&apos;est bien vous&nbsp;?</h1>
      <p className="mb-6 mt-2 max-w-2xl text-base text-slate-600">
        {inv.partnerName} ({K.label.toLowerCase()}) a inscrit votre entreprise. Sentinelle repère les faux RIB, les faux patrons et les faux
        fournisseurs avant le virement. Vous n&apos;avez rien à remplir.
      </p>

      <section aria-labelledby="fiche" className="mb-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 id="fiche" className="flex items-center gap-2 text-lg font-semibold text-slate-900">
          <Building2 aria-hidden className="h-5 w-5 text-brand-700" /> {inv.companyName}
        </h2>
        <dl className="mt-2 grid gap-x-6 gap-y-1 text-sm text-slate-700 sm:grid-cols-2">
          {inv.siren && (<div><dt className="inline text-slate-500">SIREN : </dt><dd className="inline">{inv.siren.replace(/(\d{3})(?=\d)/g, "$1 ")}</dd></div>)}
          <div><dt className="inline text-slate-500">Votre adresse : </dt><dd className="inline">{inv.email.replace(/^(.{1,2})[^@]*/, "$1•••")}</dd></div>
        </dl>
        <p className="mt-3 flex items-start gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
          <BadgeCheck aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Déjà vérifié par {inv.partnerName} : {attested.join(", ")}. Aucune pièce à envoyer.</span>
        </p>
      </section>

      <QuickActivate token={token} partnerName={inv.partnerName} emailMasked={inv.email.replace(/^(.{1,2})[^@]*/, "$1•••")} />
      <p className="mt-6 text-xs text-slate-500">
        Vous ne connaissez pas {inv.partnerName}&nbsp;? N&apos;activez rien et contactez directement votre conseiller, par un numéro que vous connaissez déjà.
      </p>
    </OnboardingShell>
  );
}
