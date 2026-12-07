import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "../login-form";
import { SocialLogin } from "../social-login";
import { BrandLogo } from "@/components/brand-logo";
import { safeNext } from "@/lib/safe-next";

export const metadata: Metadata = { title: "Connexion partenaire" };

/** PARCOURS PARTENAIRE (banques, cabinets d'expertise comptable, assureurs et courtiers) : arrivée sur /portefeuille. */
export default async function PartnerLoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  return (
    <>
      <p className="enter text-xs font-semibold uppercase tracking-wider text-brand-700">Espace partenaire</p>
      <h1 className="enter mt-1 text-2xl font-semibold tracking-tight">Connexion partenaire</h1>
      <p className="enter mb-6 mt-1 text-sm text-slate-600">Banques, cabinets d&apos;expertise comptable, assureurs et courtiers : retrouvez le portefeuille des entreprises que vous protégez.</p>
      <LoginForm
        next={next}
        signup={{ lead: "Pas encore partenaire ?", href: "/signup/partenaire", label: "Demander l'agrément" }}
        alternatives={<SocialLogin next={next} logos={{ google: <BrandLogo name="google-icon" className="h-4 w-4" />, microsoft: <BrandLogo name="microsoft-icon" className="h-4 w-4" /> }} />}
      />
      <p className="mt-6 text-sm text-slate-600">
        Vous êtes une entreprise protégée&nbsp;? <Link href="/login" className="font-medium text-brand-700 underline underline-offset-4 hover:text-brand-900">Connexion entreprise</Link>
      </p>
    </>
  );
}
