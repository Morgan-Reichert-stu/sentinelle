import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "./login-form";
import { SocialLogin } from "./social-login";
import { BrandLogo } from "@/components/brand-logo";
import { safeNext } from "@/lib/safe-next";

export const metadata: Metadata = { title: "Connexion" };

/**
 * PARCOURS ENTREPRISE. Les deux autres parcours ont leur propre porte : /login/partenaire (banques, cabinets,
 * assureurs) et /login/equipe (équipe Sentinelle). Après connexion, chacun arrive chez lui (src/core/auth/home.ts).
 */
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next: rawNext, error } = await searchParams;
  const next = safeNext(rawNext);
  return (
    <>
      <h1 className="enter text-2xl font-semibold tracking-tight">Bon retour</h1>
      <p className="enter mb-6 mt-1 text-sm text-slate-600">Connectez-vous à l&apos;espace de votre entreprise.</p>
      {error && (
        <p role="alert" className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
          La connexion n&apos;a pas abouti. Réessayez, ou connectez-vous avec votre mot de passe ou un code reçu par mail.
        </p>
      )}
      <LoginForm
        next={next}
        alternatives={<SocialLogin next={next} logos={{ google: <BrandLogo name="google-icon" className="h-4 w-4" />, microsoft: <BrandLogo name="microsoft-icon" className="h-4 w-4" /> }} />}
      />
      <p className="mt-6 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600 ring-1 ring-slate-200">
        Vous êtes une banque, un cabinet d&apos;expertise comptable ou un assureur&nbsp;?{" "}
        <Link href="/login/partenaire" className="font-medium text-brand-700 underline underline-offset-4 hover:text-brand-900">Espace partenaire</Link>
      </p>
    </>
  );
}
