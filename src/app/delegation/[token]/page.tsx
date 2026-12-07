import type { Metadata } from "next";
import { Building2, Clock, Mail, ShieldCheck, UserRound, XCircle } from "lucide-react";
import { readDelegation } from "@/core/security/delegation";
import { OnboardingShell } from "@/components/onboarding/shell";
import { DelegationAnswerForm } from "./answer-form";

export const metadata: Metadata = { title: "Confirmer une délégation", robots: { index: false, follow: false }, referrer: "no-referrer" };

/**
 * PAGE PUBLIQUE ouverte par le dirigeant depuis le mail de délégation (sans compte).
 * N'affiche que le nécessaire : qui demande, pour quelle entreprise, à quelle adresse le lien a été envoyé.
 * Une fois le lien utilisé ou expiré : message générique, sans aucun nom.
 */
export default async function DelegationPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const d = /^[A-Za-z0-9_-]{20,64}$/.test(token) ? await readDelegation(token) : null;

  return (
    <OnboardingShell>
      {!d ? (
        <Notice title="Lien invalide" text="Ce lien n'existe pas ou a été mal copié. Si vous attendiez une demande, demandez à la personne de la renvoyer." />
      ) : d.state === "accepted" || d.state === "refused" ? (
        // Lien déjà utilisé : message générique, sans nom de personne ni d'entreprise (le lien a pu être transféré)
        <Notice title="Lien déjà utilisé" text="Une réponse a déjà été donnée à cette demande. Ce lien ne sert plus." />
      ) : d.state === "expired" ? (
        <Notice icon="clock" title="Ce lien a expiré" text="Les liens de délégation sont valables 7 jours. Si la demande est légitime, la personne peut la renvoyer depuis Sentinelle." />
      ) : (
        <div className="mx-auto max-w-xl">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">Confirmez-vous cette délégation ?</h1>
          <p className="mt-2 text-base text-slate-600">
            Une personne a créé l&apos;espace Sentinelle de votre entreprise et indique agir pour votre compte. Ne confirmez que si vous la connaissez et lui confiez ce rôle.
          </p>

          <section aria-label="La demande" className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <dl className="space-y-3 text-sm">
              <Item icon={UserRound} label="Demandée par">
                <span className="font-semibold">{d.requester.name}</span>{d.requester.jobTitle ? `, ${d.requester.jobTitle}` : ""}
                <span className="block break-all text-slate-600">{d.requester.email}</span>
              </Item>
              <Item icon={Building2} label="Pour l'entreprise">
                <span className="font-semibold">{d.company.name}</span>
                {d.company.siren && <span className="block text-slate-600">SIREN {d.company.siren.replace(/(\d{3})(?=\d)/g, "$1 ")}</span>}
              </Item>
              <Item icon={Mail} label="Envoyée au dirigeant">
                {d.leaderName ? <>{d.leaderName}<span className="block break-all text-slate-600">{d.leaderEmail}</span></> : <span className="break-all">{d.leaderEmail}</span>}
              </Item>
            </dl>
            <div className="mt-6">
              <DelegationAnswerForm token={token} requester={d.requester.name} company={d.company.name} />
            </div>
          </section>

          <p className="mt-4 flex items-start gap-2 text-xs text-slate-600">
            <ShieldCheck aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
            Sans compte, lien à usage unique. Sentinelle ne vous demandera jamais de mot de passe, de code reçu par SMS ni de coordonnées bancaires.
          </p>
        </div>
      )}
    </OnboardingShell>
  );
}

function Item({ icon: Icon, label, children }: { icon: typeof Mail; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <Icon aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
      <div className="min-w-0">
        <dt className="text-xs text-slate-600">{label}</dt>
        <dd className="text-slate-900">{children}</dd>
      </div>
    </div>
  );
}

function Notice({ title, text, icon }: { title: string; text: string; icon?: "clock" }) {
  const Icon = icon === "clock" ? Clock : XCircle;
  return (
    <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
      <Icon aria-hidden className="mx-auto mb-3 h-10 w-10 text-slate-500" />
      <h1 className="text-lg font-semibold text-slate-900">{title}</h1>
      <p className="mt-2 text-sm text-slate-600">{text}</p>
    </div>
  );
}
