import type { Metadata } from "next";
import { Network } from "lucide-react";
import { invitationByToken } from "@/core/network/invitations";
import { PARTNER_KINDS, portfolioInvitation } from "@/core/partners/portfolio";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = { title: "Créer ma page gratuite" };

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ invite?: string; partner?: string; partenaire?: string }> }) {
  const { invite, partner, partenaire } = await searchParams;
  const viaPartner = partner ? await portfolioInvitation(partner) : null;
  const inv = invite ? await invitationByToken(invite) : null;
  const valid = inv && !inv.expired && !inv.joined;
  const asPartner = partenaire === "1" && !valid && !viaPartner;
  return (
    <>
      {viaPartner && (
        <div className="mb-6 flex items-start gap-3 rounded-xl bg-brand-50 p-4 text-sm text-brand-900">
          <Network className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
          <p>
            <span className="font-semibold">{viaPartner.partnerName}</span> ({PARTNER_KINDS[viaPartner.partnerKind].label.toLowerCase()}) vous équipe de Sentinelle.
            {viaPartner.attested ? " Ses vérifications sont reprises : votre certification démarre avancée." : ""}
          </p>
        </div>
      )}
      {valid && (
        <div className="mb-6 flex items-start gap-3 rounded-xl bg-brand-50 p-4 text-sm text-brand-900">
          <Network className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
          <p><span className="font-semibold">{inv.inviter?.name}</span> vous invite à rejoindre le Réseau Sentinelle. Créez la page de votre entreprise, puis certifiez vos coordonnées.</p>
        </div>
      )}
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
        {asPartner ? "Équipez vos clients" : "Créez la page de votre entreprise"}
      </h1>
      {asPartner ? (
        <p className="mb-8 mt-2 max-w-xl text-base text-slate-600">
          Nous vérifions d&apos;abord votre habilitation (Ordre des experts-comptables, ORIAS ou ACPR). Ensuite, vous ajoutez vos clients par leur SIREN. Ils ne paient rien.
        </p>
      ) : (
        <p className="mb-8 mt-2 max-w-xl text-base text-slate-600">
          Environ trois minutes pour créer votre espace, gratuitement. La vérification (identité, téléphone) vient ensuite&nbsp;: vous pouvez la faire tout de suite ou plus tard.
        </p>
      )}
      <SignupForm
        invite={valid ? invite : undefined}
        defaults={valid ? { companyName: inv.company_name, email: inv.email, siren: inv.siren ?? "" } : viaPartner ? { companyName: viaPartner.companyName, email: viaPartner.email ?? "", siren: viaPartner.siren ?? "" } : undefined}
        partner={viaPartner && partner ? { token: partner, name: viaPartner.partnerName } : undefined}
        startAsPartner={asPartner}
      />
    </>
  );
}
