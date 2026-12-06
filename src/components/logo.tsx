import { cn } from "@/lib/utils";

/**
 * LOGO SENTINELLE — « l'hexagone plein » (fichiers SVG dans public/brand/) :
 * l'Hexagone (la France) en aplat bleu nuit, la serrure en réserve blanche (la sécurité).
 * Sobre et institutionnel. Versions : couleur, noir, blanc (fonds sombres).
 * PNG, icônes et favicon régénérés par scripts/make-icons.ts.
 * Le nom, en minuscules rondes, à côté.
 */
export function LogoMark({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- petit logo statique, déjà optimisé
    <img
      src={inverted ? "/brand/sentinelle-mark-white.svg" : "/brand/sentinelle-mark.svg"}
      alt=""
      aria-hidden
      className={cn("h-10 w-auto shrink-0", className)}
    />
  );
}

export function Logo({ className = "", inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)} aria-label="Sentinelle">
      <LogoMark inverted={inverted} />
      <span className={cn("text-2xl font-semibold leading-none tracking-[-0.015em]", inverted ? "text-white" : "text-brand-900")}>Sentinelle</span>
    </div>
  );
}
