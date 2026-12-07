import type { Metadata } from "next";
import { PartnerForm } from "./partner-form";

export const metadata: Metadata = { title: "Équiper mes clients" };

/** Candidature d'un partenaire de confiance (banque, cabinet, assureur ou courtier), vérifiée à la main. */
export default function PartnerApplicationPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">Équiper mes clients</h1>
      <p className="mb-3 mt-2 max-w-2xl text-base text-slate-600">
        Banques, cabinets d&apos;expertise comptable, assureurs et courtiers&nbsp;: vous connaissez déjà vos clients. Votre attestation suffit pour
        qu&apos;ils démarrent certifiés sur Sentinelle, gratuitement.
      </p>
      <ol className="mb-8 max-w-2xl space-y-1 text-sm text-slate-600">
        <li><span className="font-semibold text-slate-800">1.</span> Vous candidatez (environ 3 minutes).</li>
        <li><span className="font-semibold text-slate-800">2.</span> L&apos;équipe Sentinelle vérifie votre numéro sur le registre officiel (Ordre des experts-comptables, ORIAS ou REGAFI).</li>
        <li><span className="font-semibold text-slate-800">3.</span> Une fois agréé, vous inscrivez vos clients par leur SIREN depuis votre portefeuille.</li>
      </ol>
      <PartnerForm />
    </>
  );
}
