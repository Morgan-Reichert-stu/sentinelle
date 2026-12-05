import type { Metadata } from "next";
import { Network } from "lucide-react";
import { invitationByToken } from "@/core/network/invitations";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = { title: "Déclarer mon entreprise" };

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ invite?: string }> }) {
  const { invite } = await searchParams;
  const inv = invite ? await invitationByToken(invite) : null;
  const valid = inv && !inv.expired && !inv.joined;
  return (
    <>
      {valid && (
        <div className="mb-6 flex items-start gap-3 rounded-2xl bg-brand-50 p-4 text-sm text-brand-900">
          <Network className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
          <p><span className="font-semibold">{inv.inviter?.name}</span> vous invite à rejoindre le Réseau Sentinelle. Créez la page de votre entreprise, puis certifiez vos coordonnées.</p>
        </div>
      )}
      <h1 className="text-2xl font-semibold tracking-tight">{valid ? "Créez la page de votre entreprise" : "Déclarez votre entreprise"}</h1>
      <p className="mb-6 mt-1 text-sm text-slate-500">
        Trois minutes. Vous serez l&apos;administrateur de l&apos;espace ; vous certifierez ensuite votre domaine et vos coordonnées bancaires.
      </p>
      <SignupForm
        invite={valid ? invite : undefined}
        defaults={valid ? { companyName: inv.company_name, email: inv.email, siren: inv.siren ?? "" } : undefined}
      />
    </>
  );
}
