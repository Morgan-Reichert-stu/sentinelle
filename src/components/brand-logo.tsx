import logos from "@iconify-json/logos/icons.json";
import { siOdoo, siSage, type SimpleIcon } from "simple-icons";

/**
 * Logos de marques (usage nominatif : indiquer avec quels outils Sentinelle se connecte).
 * Sources : @iconify-json/logos (logos couleur), simple-icons (monochromes officiels)
 * et icônes officielles des éditeurs dans public/logos (voir public/logos/SOURCES.md).
 */
const SIMPLE: Record<string, SimpleIcon> = { sage: siSage, odoo: siOdoo };

const FILES: Record<string, { src: string; label: string }> = {
  sellsy: { src: "/logos/sellsy.png", label: "Sellsy" },
  axonaut: { src: "/logos/axonaut.png", label: "Axonaut" },
  lucca: { src: "/logos/lucca.png", label: "Lucca" },
  payfit: { src: "/logos/payfit.svg", label: "PayFit" },
  factorial: { src: "/logos/factorial.png", label: "Factorial" },
  pennylane: { src: "/logos/pennylane.svg", label: "Pennylane" },
  cegid: { src: "/logos/cegid.png", label: "Cegid" },
  ebp: { src: "/logos/ebp.png", label: "EBP" },
};

type IconifyIcon = { body: string; width?: number; height?: number };
const ICONIFY = logos as { icons: Record<string, IconifyIcon>; width?: number; height?: number };

export type BrandName =
  | "microsoft-icon" | "microsoft-teams" | "google-icon" | "google-gmail" | "google-calendar" | "hubspot"
  | "salesforce" | "pipedrive" | "slack-icon" | "chrome" | "sage" | "odoo"
  | "sellsy" | "axonaut" | "lucca" | "payfit" | "factorial" | "pennylane" | "cegid" | "ebp";

export function BrandLogo({ name, className = "h-5 w-5" }: { name: BrandName; className?: string }) {
  const file = FILES[name];
  if (file) {
    // eslint-disable-next-line @next/next/no-img-element -- petites icônes statiques, <img> suffit
    return <img src={file.src} alt={file.label} title={file.label} className={`${className} rounded-[22%] object-contain`} />;
  }
  const si = SIMPLE[name];
  if (si) {
    return (
      <svg role="img" viewBox="0 0 24 24" className={className} fill={`#${si.hex}`} aria-label={si.title}>
        <path d={si.path} />
      </svg>
    );
  }
  const icon = ICONIFY.icons[name];
  if (!icon) return null;
  const w = icon.width ?? ICONIFY.width ?? 256;
  const h = icon.height ?? ICONIFY.height ?? 256;
  // Contenu SVG issu d'un paquet versionné (pas d'entrée utilisateur).
  return <svg role="img" aria-label={name} viewBox={`0 0 ${w} ${h}`} className={className} dangerouslySetInnerHTML={{ __html: icon.body }} />;
}
