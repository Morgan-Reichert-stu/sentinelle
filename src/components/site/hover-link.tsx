import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Bouton-lien du site : un seul libellé (lu une fois par les lecteurs d'écran), survol contrasté,
 * contour de focus visible au clavier.
 * light : bouton blanc (sur fond bleu nuit) ; dark : bouton bleu (sur fond clair).
 */
export function HoverLink({ href, children, variant = "dark", size = "md", className }: { href: string; children: ReactNode; variant?: "light" | "dark"; size?: "sm" | "md"; className?: string }) {
  const light = variant === "light";
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex w-auto items-center justify-center rounded-full border text-center font-semibold transition-[background-color,border-color,color] duration-150 ease-out motion-reduce:transition-none",
        "focus-visible:outline-2 focus-visible:outline-offset-2",
        size === "md" ? "min-h-12 px-7 py-2 text-[15px]" : "min-h-10 px-5 py-1.5 text-sm",
        light
          ? "border-white bg-white text-brand-900 hover:border-brand-100 hover:bg-brand-100 focus-visible:outline-white"
          : "border-brand-700 bg-brand-700 text-white hover:border-brand-800 hover:bg-brand-800 focus-visible:outline-brand-700",
        className,
      )}
    >
      {children}
    </Link>
  );
}
