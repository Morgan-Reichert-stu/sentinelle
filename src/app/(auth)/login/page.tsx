import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Connexion" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Bon retour 👋</h1>
      <p className="mb-8 mt-1 text-sm text-slate-500">Connectez-vous à l&apos;espace de votre entreprise.</p>
      <LoginForm next={next} />
    </>
  );
}
