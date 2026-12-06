import Link from "next/link";
import { ArrowRight, Crown, Mail, ShieldCheck, FileWarning, Fish, Globe, Landmark, MousePointerClick, PhoneCall, Siren, Smartphone, UserX, type LucideIcon } from "lucide-react";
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
    <header className="border-b bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <Link href="/guide" aria-label="Guide Sentinelle : accueil">
          <Logo />
        </Link>
        <Link href="/guide" className="rounded-full bg-brand-50 px-3 py-1.5 text-sm font-semibold text-brand-700 hover:bg-brand-100">
          Que faire si… ?
        </Link>
      </div>
    </header>
  );
}

export function GuideFooterCta() {
  return (
    <section aria-labelledby="cta-title" className="grid gap-3 md:grid-cols-[1.4fr_1fr]">
      <div className="rounded-3xl bg-brand-600 p-6 text-white sm:p-8">
        <ShieldCheck className="h-10 w-10 text-teal-300" aria-hidden />
        <h2 id="cta-title" className="mt-3 text-2xl font-bold">
          Être prévenu avant de payer
        </h2>
        <p className="mt-2 text-base text-brand-50">
          Sentinelle repère les faux RIB, faux patrons et faux sites, et fait confirmer par le vrai partenaire. Gratuit pour se déclarer.
        </p>
        <Link href="/signup" className="mt-5 inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-base font-bold text-brand-700 hover:bg-brand-50">
          Protéger mon entreprise <ArrowRight className="h-5 w-5" aria-hidden />
        </Link>
      </div>
      <div className="rounded-3xl bg-white p-6 ring-1 ring-slate-200 sm:p-8">
        <span className="flex h-12 w-12 items-center justify-center rounded-full text-white" style={{ backgroundColor: "#0d9488" }}>
          <Mail className="h-6 w-6" aria-hidden />
        </span>
        <h2 className="mt-3 text-xl font-bold text-slate-900">Le mois de la fraude</h2>
        <p className="mt-1 text-base text-slate-600">Une lettre par mois : les arnaques du moment et les bons réflexes.</p>
        <Link href="/newsletter" className="mt-4 inline-flex items-center gap-1.5 text-base font-semibold text-teal-800 hover:underline">
          Recevoir la lettre <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
    </section>
  );
}
