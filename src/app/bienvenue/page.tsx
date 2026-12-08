import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, Globe, ScanSearch, Truck } from "lucide-react";
import { getSession } from "@/core/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { OnboardingShell } from "@/components/onboarding/shell";
import { PhoneStep } from "./phone-step";

export const metadata: Metadata = { title: "Vous êtes protégé", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/**
 * FIN DE L'ACTIVATION (geste 3). Ce qui est déjà en place, puis une seule action proposée :
 * sécuriser l'accès avec le téléphone (clé d'accès). Tout le reste viendra plus tard, une chose à la fois.
 */
export default async function WelcomePage() {
  const session = await getSession();
  const orgId = session.organization.id;
  const db = createAdminClient();
  const [{ count: suppliers }, { data: domain }] = await Promise.all([
    db.from("counterparties").select("id", { count: "exact", head: true }).eq("organization_id", orgId).eq("kind", "supplier"),
    db.from("org_channels").select("value").eq("organization_id", orgId).eq("kind", "domain").eq("status", "verified").limit(1).maybeSingle(),
  ]);
  const n = suppliers ?? 0;

  return (
    <OnboardingShell>
      <CheckCircle2 aria-hidden className="h-12 w-12 text-emerald-600" />
      <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-900">Vous êtes protégé.</h1>
      <p className="mt-2 max-w-2xl text-base text-slate-600">
        {session.organization.name} est maintenant dans le réseau Sentinelle. Avant un virement, nous vous dirons si quelque chose cloche.
      </p>

      <ul className="mt-6 space-y-3">
        <li className="flex items-start gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
          <Truck aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-brand-700" />
          <span className="text-sm text-slate-700">
            {n > 0 ? (
              <><b>{n} fournisseur{n > 1 ? "s" : ""}</b> sous surveillance : un changement de coordonnées bancaires inhabituel déclenchera une alerte.</>
            ) : (
              <>Aucun fournisseur pour l&apos;instant : ajoutez-les quand vous voulez, ou demandez à votre cabinet de les transmettre.</>
            )}
          </span>
        </li>
        <li className="flex items-start gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
          <Globe aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-brand-700" />
          <span className="text-sm text-slate-700">
            {domain ? (
              <>Votre domaine <b>{domain.value}</b> est certifié : vos partenaires sauront que vos mails viennent bien de vous.</>
            ) : (
              <>Votre domaine de messagerie n&apos;est pas encore certifié. Rien d&apos;urgent : nous vous proposerons une méthode simple plus tard.</>
            )}
          </span>
        </li>
      </ul>

      <PhoneStep />

      <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-slate-200 pt-6">
        <Link href="/verifier" className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand-700 px-5 font-semibold text-white hover:bg-brand-800">
          <ScanSearch aria-hidden className="h-5 w-5" /> Un doute sur un RIB ou un mail ? Vérifier
        </Link>
        <Link href="/" className="text-sm font-medium text-slate-700 underline underline-offset-4 hover:text-slate-900">Ouvrir mon espace</Link>
      </div>
    </OnboardingShell>
  );
}
