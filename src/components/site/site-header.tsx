"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { HoverLink } from "@/components/site/hover-link";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "#preuves", label: "Produit" },
  { href: "#essai", label: "Essayer" },
  { href: "#fonctionnement", label: "Comment ça marche" },
  { href: "#reseau", label: "Réseau" },
  { href: "#tarifs", label: "Tarifs" },
];

/** En-tête : ombre au défilement, lien de la section affichée souligné, bouton toujours visible sur mobile. */
export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState("");
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    const io = new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && setActive(`#${e.target.id}`)), { rootMargin: "-45% 0px -50% 0px" });
    NAV.forEach((n) => { const el = document.querySelector(n.href); if (el) io.observe(el); });
    return () => { removeEventListener("scroll", onScroll); io.disconnect(); };
  }, []);
  return (
    <>
      <header className={cn("sticky top-0 z-30 border-b bg-white/90 backdrop-blur transition-shadow", scrolled ? "border-slate-200 shadow-[0_6px_20px_-12px_rgba(13,37,86,0.25)]" : "border-transparent")}>
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-8 px-6">
          <Link href="/site" aria-label="Sentinelle, accueil"><Logo className="[&_img]:h-8 [&_span]:text-xl" /></Link>
          <nav className="hidden flex-1 gap-6 text-sm md:flex">
            {NAV.map((n) => (
              <a key={n.href} href={n.href} className={cn("border-b-2 py-1 transition-colors", active === n.href ? "border-brand-600 text-slate-900" : "border-transparent text-slate-600 hover:text-slate-900")}>{n.label}</a>
            ))}
            <Link href="/guide" className="border-b-2 border-transparent py-1 text-slate-600 hover:text-slate-900">Guide</Link>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Link href="/login" className="hidden h-10 items-center rounded-md px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 sm:inline-flex">Se connecter</Link>
            <HoverLink href="/signup" size="sm" className="hidden sm:inline-flex">Essayer gratuitement</HoverLink>
            <Link href="/login" className="inline-flex h-10 items-center rounded-md px-3 text-sm font-medium text-slate-700 sm:hidden">Se connecter</Link>
          </div>
        </div>
      </header>
      {/* Mobile : l'action principale reste à portée de pouce */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur sm:hidden">
        <HoverLink href="/signup" className="w-full">Essayer gratuitement</HoverLink>
      </div>
    </>
  );
}
