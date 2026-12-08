import type { Metadata } from "next";
import { CheckCircle2, Globe, XCircle } from "lucide-react";
import { mailboxProof } from "@/core/network/domain-proof";
import { OnboardingShell } from "@/components/onboarding/shell";
import { ConfirmDomainForm } from "./confirm-form";

export const metadata: Metadata = { title: "Confirmer un domaine", robots: { index: false, follow: false }, referrer: "no-referrer" };

/**
 * Lien reçu sur admin@ / postmaster@ / webmaster@ du domaine. Ouvrir la page ne certifie rien :
 * il faut cliquer sur « Confirmer » (les antivirus de messagerie ouvrent les liens tout seuls).
 */
export default async function ConfirmDomainPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const p = await mailboxProof(token);
  if (!p || p === "expired") {
    return (
      <OnboardingShell>
        <div className="rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-slate-200">
          <XCircle aria-hidden className="mx-auto mb-3 h-10 w-10 text-slate-400" />
          <h1 className="text-xl font-semibold">{p === "expired" ? "Ce lien a expiré" : "Lien invalide ou déjà utilisé"}</h1>
          <p className="mt-2 text-sm text-slate-600">Rien n&apos;a été certifié. L&apos;entreprise peut demander un nouveau lien depuis son espace Sentinelle.</p>
        </div>
      </OnboardingShell>
    );
  }
  return (
    <OnboardingShell>
      <div className="rounded-2xl bg-white p-8 shadow-sm ring-1 ring-slate-200">
        <Globe aria-hidden className="mb-3 h-10 w-10 text-brand-700" />
        <h1 className="text-2xl font-semibold tracking-tight">Le domaine {p.domain} appartient-il à {p.orgName}&nbsp;?</h1>
        <p className="mt-3 text-slate-600">
          Ce lien est arrivé sur <b>{p.mailbox}</b>, une adresse que seule la personne qui gère le domaine peut lire. En confirmant, vous
          permettez à Sentinelle d&apos;afficher {p.domain} comme le domaine officiel de {p.orgName} (badge « Entreprise vérifiée » sur son site,
          bandeau « Expéditeur certifié » pour ses partenaires).
        </p>
        <ul className="mt-4 space-y-1.5 text-sm text-slate-600">
          <li className="flex gap-2"><CheckCircle2 aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> Aucun accès à votre domaine ni à vos mails n&apos;est demandé.</li>
          <li className="flex gap-2"><CheckCircle2 aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> Vous ne connaissez pas cette entreprise ? Ne confirmez pas : rien ne sera certifié.</li>
        </ul>
        <ConfirmDomainForm token={token} domain={p.domain} />
      </div>
    </OnboardingShell>
  );
}
