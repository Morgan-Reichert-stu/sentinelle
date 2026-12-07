import Link from "next/link";
import { OnboardingShell } from "@/components/onboarding/shell";

export default function SignupLayout({ children }: { children: React.ReactNode }) {
  return (
    <OnboardingShell
      aside={
        <p className="text-sm text-slate-600">
          <span className="hidden sm:inline">Déjà un compte ? </span>
          <Link href="/login" className="font-medium text-brand-700 underline-offset-2 hover:underline">Se connecter</Link>
        </p>
      }
    >
      {children}
    </OnboardingShell>
  );
}
