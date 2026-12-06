import type { Metadata } from "next";
import { FlaskConical } from "lucide-react";
import { DEMO_ACCOUNTS } from "@/core/demo/accounts";
import { env } from "@/lib/env";
import { switchDemoAccount } from "../actions";
import { LoginForm } from "./login-form";
import { SocialLogin } from "./social-login";
import Link from "next/link";
import { SubscribeForm } from "@/components/newsletter/subscribe-form";
import { BrandLogo } from "@/components/brand-logo";

export const metadata: Metadata = { title: "Connexion" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Bon retour 👋</h1>
      <p className="mb-8 mt-1 text-sm text-slate-500">Connectez-vous à l&apos;espace de votre entreprise.</p>
      {error && (
        <p role="alert" className="mb-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800">
          {error === "personal" ? "Ce compte est une messagerie personnelle : connectez-vous avec le compte de votre entreprise." : "La connexion n'a pas abouti. Réessayez, ou recevez un code par mail."}
        </p>
      )}
      <SocialLogin next={next} logos={{ google: <BrandLogo name="google-icon" className="h-4 w-4" />, microsoft: <BrandLogo name="microsoft-icon" className="h-4 w-4" /> }} />
      <LoginForm next={next} />

      {/* Newsletter publique */}
      <section className="mt-8 rounded-2xl border border-slate-200 p-4">
        <p className="text-sm font-semibold text-slate-800">Le mois de la fraude</p>
        <p className="mb-3 mt-0.5 text-xs text-slate-500">
          Les attaques les plus fréquentes du mois et comment les éviter, une fois par mois. <Link href="/newsletter" className="font-medium text-brand-700 hover:underline">Voir un numéro</Link>
        </p>
        <SubscribeForm />
      </section>

      {/* Démo uniquement : accès en un clic aux comptes fictifs */}
      {env.DEMO_MODE && (
        <section className="mt-8 rounded-2xl border border-dashed border-brand-200 bg-brand-50/40 p-4">
          <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-brand-700"><FlaskConical className="h-3.5 w-3.5" /> Démo rapide</p>
          <p className="mb-3 text-xs text-slate-500">Ou tapez « demo », « demo 2 », « trr », « cabinet » ou « banque » à la place de l&apos;adresse.</p>
          <div className="flex flex-wrap gap-2">
            {DEMO_ACCOUNTS.map((a) => (
              <form key={a.key} action={switchDemoAccount}>
                <input type="hidden" name="account" value={a.key} />
                <input type="hidden" name="next" value={next ?? "/"} />
                <button title={a.role} className="rounded-full bg-white px-3 py-1.5 text-xs font-medium text-slate-700 ring-1 ring-slate-200 transition hover:bg-brand-50 hover:text-brand-800 hover:ring-brand-300">
                  {a.name.split(" ")[0]} · {a.company.replace(" Expertise", "").replace("Transports Rapides du Rhône", "TRR")}
                </button>
              </form>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
