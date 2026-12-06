import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Bouton-lien du site, d'après « Interactive Hover Button » (Magic UI) : au survol, le point
 * s'étend et remplit le bouton, le texte glisse et une flèche apparaît.
 * light : bouton blanc (sur fond bleu nuit) ; dark : bouton bleu (sur fond clair).
 */
export function HoverLink({ href, children, variant = "dark", size = "md", className }: { href: string; children: ReactNode; variant?: "light" | "dark"; size?: "sm" | "md"; className?: string }) {
  const light = variant === "light";
  return (
    <Link
      href={href}
      className={cn(
        "group relative inline-flex w-auto items-center justify-center overflow-hidden rounded-full border text-center font-semibold",
        size === "md" ? "h-12 px-7 text-[15px]" : "h-10 px-5 text-sm",
        light ? "border-white bg-white text-brand-900" : "border-brand-700 bg-brand-700 text-white",
        className,
      )}
    >
      <span className="flex items-center justify-center gap-2">
        <span className={cn("h-2 w-2 rounded-full transition-all duration-300 group-hover:scale-[100.8]", light ? "bg-brand-700" : "bg-white")} />
        <span className="inline-block transition-all duration-300 group-hover:translate-x-12 group-hover:opacity-0">{children}</span>
      </span>
      <span className={cn("absolute top-0 z-10 flex h-full w-full translate-x-12 items-center justify-center gap-2 opacity-0 transition-all duration-300 group-hover:-translate-x-1 group-hover:opacity-100", light ? "text-white" : "text-brand-900")}>
        <span>{children}</span>
        <ArrowRight className="h-4 w-4" />
      </span>
    </Link>
  );
}
