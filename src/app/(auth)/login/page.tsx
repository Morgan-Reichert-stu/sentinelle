import type { Metadata } from "next";
import { LoginForm } from "./login-form";
import { SocialLogin } from "./social-login";
import { BrandLogo } from "@/components/brand-logo";
import { safeNext } from "@/lib/safe-next";

export const metadata: Metadata = { title: "Connexion" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next: rawNext, error } = await searchParams;
  const next = safeNext(rawNext);
  return (
    <>
      <h1 className="enter text-2xl font-semibold tracking-tight">Bon retour</h1>
      <p className="enter mb-6 mt-1 text-sm text-slate-600">Connectez-vous à l&apos;espace de votre entreprise.</p>
      {error && (
        <p role="alert" className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
          {error === "personal" ? "Ce compte est une messagerie personnelle : connectez-vous avec le compte de votre entreprise." : "La connexion n'a pas abouti. Réessayez, ou recevez un code par mail."}
        </p>
      )}
      <LoginForm
        next={next}
        alternatives={<SocialLogin next={next} logos={{ google: <BrandLogo name="google-icon" className="h-4 w-4" />, microsoft: <BrandLogo name="microsoft-icon" className="h-4 w-4" /> }} />}
      />

    </>
  );
}
