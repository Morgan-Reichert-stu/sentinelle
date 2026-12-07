import type { ReactNode } from "react";
import Link from "next/link";
import { Alveole } from "@/components/site/kit";
import { cn } from "@/lib/utils";

/** « En savoir plus » vers la page détaillée d'une section : libellé explicite, cible de 44 px, focus visible. */
export function MoreLink({ href, children, dark = false, className }: { href: string; children: ReactNode; dark?: boolean; className?: string }) {
  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex min-h-11 items-start gap-2 py-2.5 font-semibold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2",
        dark ? "text-white focus-visible:outline-white" : "text-brand-700 focus-visible:outline-brand-700",
        className,
      )}
    >
      <Alveole tone={dark ? "beacon" : "brand"} outline className="mt-[0.3em] h-3.5 w-3" />
      {children}
    </Link>
  );
}
