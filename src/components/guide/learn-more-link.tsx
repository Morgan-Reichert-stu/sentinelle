import Link from "next/link";
import { ArrowRight, Crown, FileWarning, Fish, Globe, Landmark, MousePointerClick, PhoneCall, Siren, Smartphone, UserX, type LucideIcon } from "lucide-react";
import { getSituation, type GuideIconName } from "@/core/guide/situations";
import { cn } from "@/lib/utils";

/**
 * GUIDE « QUE FAIRE SI… ? » — petits composants partagés.
 *  - <LearnMoreLink slug="faux-rib" /> : lien « En savoir plus → » vers la fiche publique
 *    (à poser dans une alerte : slug obtenu par guideSlugForAlert).
 *  - <GuideIcon name="Landmark" /> : icône d'une fiche (pages du guide).
 *  Les pages /guide utilisent la coquille commune du site (SiteShell).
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
