import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { accountKind, HOME } from "@/core/auth/home";
import { logout } from "@/app/(auth)/actions";
import { Logo } from "@/components/logo";
import { Card } from "@/components/ui";

/**
 * Compte sans entreprise. Depuis la V1, un compte ne crée plus d'entreprise lui-même :
 * l'entreprise est inscrite par sa banque, son cabinet ou son assureur (lien d'activation),
 * ou un administrateur de l'espace invite la personne (Réglages > Équipe).
 */
export default async function OnboardingPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const kind = await accountKind(user.id);
  if (kind !== "none") redirect(HOME[kind]);

  return (
    <div className="flex min-h-screen items-center justify-center px-6">
      <Card className="w-full max-w-lg p-8">
        <Logo className="mb-6" />
        <h1 className="text-xl font-semibold">Votre compte n&apos;est rattaché à aucune entreprise</h1>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-slate-600">
          <li>Votre banque, votre expert-comptable ou votre assureur vous a inscrit&nbsp;? Ouvrez le lien d&apos;activation reçu par mail.</li>
          <li>Votre entreprise a déjà un espace&nbsp;? Demandez à son administrateur de vous inviter (Réglages &gt; Équipe).</li>
          <li>Sinon&nbsp;: <Link href="/signup" className="font-medium text-brand-700 underline underline-offset-2">mon entreprise veut être protégée</Link>.</li>
        </ul>
        <form action={logout} className="mt-6">
          <button className="text-sm font-medium text-slate-600 underline-offset-4 hover:underline">Se déconnecter</button>
        </form>
      </Card>
    </div>
  );
}
