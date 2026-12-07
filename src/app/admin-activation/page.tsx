import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { staffDb } from "@/core/staff/db";
import { Logo } from "@/components/logo";
import { Card } from "@/components/ui";
import { TotpSetup } from "@/app/(app)/settings/securite/totp-setup";

export const metadata: Metadata = { title: "Activer la console d'équipe", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/**
 * Activation de la double authentification pour un membre de l'équipe Sentinelle.
 * Hors de la console (dont la mise en page l'exige déjà) et hors de l'espace client (qui exige une entreprise) :
 * un membre de l'équipe n'a pas forcément d'entreprise. Non-membre → 404, comme le reste de la console.
 */
export default async function StaffActivationPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/admin");
  const { data: row } = await staffDb().from("staff_members").select("role").eq("user_id", user.id).maybeSingle();
  if (!row) notFound();

  const { data: factors } = await supabase.auth.mfa.listFactors();
  if (factors?.totp?.some((f) => f.status === "verified")) redirect("/admin");

  return (
    <div className="flex min-h-dvh items-center justify-center bg-slate-50 px-6 py-10">
      <Card className="w-full max-w-lg p-8">
        <Logo className="mb-6" />
        <h1 className="text-xl font-semibold text-slate-900">Activez la double authentification</h1>
        <p className="mt-2 text-sm text-slate-600">
          La console d&apos;équipe donne accès aux données de tout le réseau : elle demande, en plus du code reçu par mail,
          le code d&apos;une application d&apos;authentification sur votre téléphone.
        </p>
        <TotpSetup />
        <p className="mt-6 border-t border-slate-100 pt-4 text-sm">
          Une fois activée :{" "}
          <Link href="/admin" className="font-medium text-brand-700 underline underline-offset-2">ouvrir la console d&apos;équipe</Link>
        </p>
      </Card>
    </div>
  );
}
