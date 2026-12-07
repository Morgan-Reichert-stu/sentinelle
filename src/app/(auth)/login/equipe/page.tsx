import type { Metadata } from "next";
import { LoginForm } from "../login-form";
import { safeNext } from "@/lib/safe-next";

export const metadata: Metadata = { title: "Console d'équipe", robots: { index: false, follow: false } };

/**
 * PARCOURS ÉQUIPE SENTINELLE (console /admin). Aucun lien public n'y mène et aucune inscription n'est possible :
 * les membres sont ajoutés par `pnpm staff:add`. Mot de passe proposé d'abord (pas d'attente de mail), puis code de
 * l'application d'authentification, obligatoire pour la console. Arrivée sur /admin.
 */
export default async function StaffLoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const raw = safeNext((await searchParams).next);
  const next = raw.startsWith("/admin") ? raw : "/admin";
  return (
    <>
      <p className="enter text-xs font-semibold uppercase tracking-wider text-brand-700">Équipe Sentinelle · accès réservé</p>
      <h1 className="enter mt-1 text-2xl font-semibold tracking-tight">Console d&apos;équipe</h1>
      <p className="enter mb-6 mt-1 text-sm text-slate-600">
        Connectez-vous, puis confirmez avec le code de votre application d&apos;authentification. Chaque accès est journalisé.
      </p>
      <LoginForm next={next} signup={null} start="password" />
    </>
  );
}
