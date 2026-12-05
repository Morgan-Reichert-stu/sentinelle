import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Logo } from "@/components/logo";
import { Card } from "@/components/ui";
import { OnboardingForm } from "./onboarding-form";

export default async function OnboardingPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  return (
    <div className="flex min-h-screen items-center justify-center px-6">
      <Card className="w-full max-w-md p-8">
        <Logo className="mb-6" />
        <h1 className="text-xl font-semibold">Votre entreprise</h1>
        <p className="mb-6 mt-1 text-sm text-slate-500">Votre compte n&apos;est rattaché à aucune entreprise. Créez-en une pour commencer.</p>
        <OnboardingForm defaultName={(user.user_metadata?.full_name as string) ?? ""} />
      </Card>
    </div>
  );
}
