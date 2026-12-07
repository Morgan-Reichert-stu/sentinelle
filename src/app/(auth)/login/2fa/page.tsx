import type { Metadata } from "next";
import { TotpForm } from "./totp-form";
import { safeNext } from "@/lib/safe-next";

export const metadata: Metadata = { title: "Double authentification" };

export default async function TotpPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Double authentification</h1>
      <p id="totp-help" className="mb-6 mt-1 text-sm text-slate-600">Saisissez le code à 6 chiffres affiché dans votre application d&apos;authentification.</p>
      <TotpForm next={next} />
    </>
  );
}
