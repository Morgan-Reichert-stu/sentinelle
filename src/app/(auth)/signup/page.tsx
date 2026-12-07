import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Landmark, MailCheck, Network } from "lucide-react";
import { invitationByToken } from "@/core/network/invitations";
import { WaitlistForm } from "./waitlist-form";

export const metadata: Metadata = { title: "Mon entreprise veut être protégée" };

/**
 * V1 : une entreprise ne crée plus son espace seule. Sa banque, son cabinet d'expertise comptable ou son
 * assureur l'inscrit (il l'a déjà vérifiée) ; sinon, elle s'inscrit sur la liste d'attente.
 */
export default async function SignupPage({ searchParams }: { searchParams: Promise<{ invite?: string; partenaire?: string }> }) {
  const { invite, partenaire } = await searchParams;
  if (partenaire === "1") redirect("/signup/partenaire");
  // Invitation d'une entreprise du réseau (un client invite son fournisseur) : on dit qui invite
  const inv = invite ? await invitationByToken(invite) : null;
  const inviter = inv && !inv.expired && !inv.joined ? inv.inviter?.name : null;

  return (
    <>
      {inviter && (
        <div className="mb-6 flex items-start gap-3 rounded-xl bg-brand-50 p-4 text-sm text-brand-900">
          <Network aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
          <p><span className="font-semibold">{inviter}</span> vous invite à rejoindre Sentinelle. Votre espace s&apos;ouvre par votre banque, votre expert-comptable ou votre assureur : voici comment faire.</p>
        </div>
      )}
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">Mon entreprise veut être protégée</h1>
      <p className="mb-8 mt-2 max-w-2xl text-base text-slate-600">
        Sentinelle est gratuit pour votre entreprise. C&apos;est votre banque, votre expert-comptable ou votre assureur qui vous inscrit&nbsp;:
        il vous connaît déjà, votre espace démarre donc certifié, sans pièce d&apos;identité à envoyer.
      </p>

      <div className="space-y-6">
        <section aria-labelledby="path-a" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 id="path-a" className="flex items-center gap-2.5 text-lg font-semibold text-slate-900">
            <MailCheck aria-hidden className="h-5 w-5 text-brand-700" /> Mon banquier, mon expert-comptable ou mon assureur me l&apos;a proposé
          </h2>
          <ol className="mt-3 space-y-2 text-sm text-slate-700">
            <li><span className="font-semibold">1.</span> Il inscrit votre entreprise depuis son espace partenaire Sentinelle.</li>
            <li><span className="font-semibold">2.</span> Vous recevez un mail de Sentinelle avec un lien d&apos;activation, sur votre adresse professionnelle.</li>
            <li><span className="font-semibold">3.</span> Un code à 6 chiffres confirme que c&apos;est bien vous, vous acceptez les conditions : votre espace est prêt.</li>
          </ol>
          <p className="mt-3 text-sm text-slate-600">
            Rien reçu&nbsp;? Regardez dans vos courriers indésirables, puis demandez à votre conseiller de renvoyer l&apos;invitation depuis son espace.
          </p>
        </section>

        <section aria-labelledby="path-b" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 id="path-b" className="flex items-center gap-2.5 text-lg font-semibold text-slate-900">
            <Landmark aria-hidden className="h-5 w-5 text-brand-700" /> Mon partenaire ne le propose pas encore
          </h2>
          <p className="mb-5 mt-1 text-sm text-slate-600">
            Laissez-nous vos coordonnées. Nous prenons contact avec votre banque ou votre cabinet, et nous vous prévenons dès qu&apos;il peut vous inscrire.
          </p>
          <WaitlistForm />
        </section>

        <p className="text-sm text-slate-600">
          Vous êtes une banque, un cabinet d&apos;expertise comptable, un assureur ou un courtier&nbsp;?{" "}
          <Link href="/signup/partenaire" className="inline-flex items-center gap-1 font-medium text-brand-700 underline-offset-4 hover:underline">
            Équiper mes clients <ArrowRight aria-hidden className="h-3.5 w-3.5" />
          </Link>
        </p>
      </div>
    </>
  );
}
