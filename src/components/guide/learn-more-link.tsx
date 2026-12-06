import Link from "next/link";
import { ArrowRight, Crown, FileWarning, Fish, Globe, Landmark, MousePointerClick, PhoneCall, Siren, Smartphone, UserX, type LucideIcon } from "lucide-react";
import { getSituation, type GuideIconName } from "@/core/guide/situations";
import { Logo } from "@/components/logo";
import { cn } from "@/lib/utils";

/**
 * GUIDE « QUE FAIRE SI… ? » — petits composants partagés.
 *  - <LearnMoreLink slug="faux-rib" /> : lien « En savoir plus → » vers la fiche publique
 *    (à poser dans une alerte : slug obtenu par guideSlugForAlert).
 *  - <GuideIcon name="Landmark" /> : icône d'une fiche (pages du guide).
 *  - <GuideHeader /> et <GuideFooterCta /> : en-tête et appel à l'action des pages /guide.
 * Sans « use client » : utilisable côté serveur comme côté client.
 */

const ICONS: Record<GuideIconName, LucideIcon> = {
  Landmark,
  Crown,
  Fish,
  FileWarning,
  PhoneCall,
  Globe,
  Smartphone,
  MousePointerClick,
  UserX,
  Siren,
};

export function GuideIcon({ name, className }: { name: GuideIconName; className?: string }) {
  const Icon = ICONS[name];
  return <Icon className={className} aria-hidden />;
}

export function LearnMoreLink({
  slug,
  className,
  label = "En savoir plus",
  newTab = false,
}: {
  slug: string | null | undefined;
  className?: string;
  label?: string;
  /** Ouvrir dans un nouvel onglet (pratique depuis le bureau simulé ou un complément) */
  newTab?: boolean;
}) {
  const situation = slug ? getSituation(slug) : null;
  if (!situation) return null;
  return (
    <Link
      href={`/guide/${situation.slug}`}
      {...(newTab ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className={cn("inline-flex items-center gap-1 text-sm font-medium text-brand-700 underline-offset-4 hover:underline", className)}
    >
      {label}
      <span className="sr-only"> : {situation.shortTitle}</span>
      <ArrowRight className="h-3.5 w-3.5" aria-hidden />
    </Link>
  );
}

export function GuideHeader() {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-5 py-4 sm:px-6">
        <Link href="/guide" aria-label="Guide Sentinelle : accueil">
          <Logo />
        </Link>
        <span className="text-sm text-slate-500">Guide · Que faire si… ?</span>
      </div>
    </header>
  );
}

export function GuideFooterCta() {
  return (
    <section aria-labelledby="cta-title" className="rounded-lg border border-slate-200 p-5 sm:p-6">
      <h2 id="cta-title" className="text-base font-semibold text-slate-900">Être prévenu avant de payer</h2>
      <p className="mt-1 text-[15px] leading-relaxed text-slate-600">
        Sentinelle repère les faux RIB, faux dirigeants et faux sites, et fait confirmer par le vrai partenaire. Gratuit pour déclarer son entreprise.
      </p>
      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-[15px]">
        <Link href="/signup" className="inline-flex items-center gap-1.5 font-semibold text-brand-700 hover:underline">
          Protéger mon entreprise <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
        <Link href="/newsletter" className="inline-flex items-center gap-1.5 font-medium text-slate-700 hover:underline">
          Recevoir « Le mois de la fraude » <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
    </section>
  );
}
