import { cn } from "@/lib/utils";

/**
 * LOGO SENTINELLE — « le cercle de famille » (fichiers SVG dans public/brand/) :
 * six personnes tournées vers le centre (la communauté des entreprises), une touche rouge
 * (la France), et la serrure au cœur (la sécurité). Couleur, noir, blanc pour les fonds sombres.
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
      className={cn("h-14 w-auto shrink-0", className)}
    />
  );
}

export function Logo({ className = "", inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)} aria-label="Sentinelle">
      <LogoMark inverted={inverted} />
      <span className={cn("text-[22px] font-semibold leading-none tracking-[-0.03em]", inverted ? "text-white" : "text-slate-800")}>sentinelle</span>
    </div>
  );
}
