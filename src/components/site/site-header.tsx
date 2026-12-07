"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MotionConfig } from "motion/react";
import { Logo, LogoMark } from "@/components/logo";
import { HoverLink } from "@/components/site/hover-link";
import { MobileNav, MobileNavHeader, MobileNavMenu, MobileNavToggle, NavBody, NavItems, Navbar } from "@/components/navs/aceternity-resizable-navbar";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "#preuves", label: "Produit" },
  { href: "#fonctionnement", label: "Comment ça marche" },
  { href: "#reseau", label: "Réseau" },
  { href: "#tarifs", label: "Tarifs" },
  { href: "/guide", label: "Guide" },
];

/**
 * En-tête du site : « Resizable Navbar » d'Aceternity UI. Pleine largeur en haut de page (barre blanche),
 * puis pilule flottante au défilement. Lien de la section affichée souligné (aucun en haut de page).
 * Sur mobile : menu repliable, et un bouton fixe en bas qui n'apparaît qu'une fois le haut de page dépassé.
 * Les animations suivent le réglage « réduire les animations » du système (MotionConfig).
 */
export function SiteHeader() {
  const [pastHero, setPastHero] = useState(false);
  const [active, setActive] = useState("");
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const visible = new Set<string>();
    const pick = () => setActive(window.scrollY < 200 ? "" : (NAV.find((n) => visible.has(n.href))?.href ?? ""));
    const onScroll = () => {
      setPastHero(window.scrollY > 520);
      if (window.scrollY < 200) setActive("");
    };
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? visible.add(`#${e.target.id}`) : visible.delete(`#${e.target.id}`)));
      pick();
    }, { rootMargin: "-45% 0px -50% 0px" });
    NAV.forEach((n) => { if (n.href.startsWith("#")) { const el = document.querySelector(n.href); if (el) io.observe(el); } });
    return () => { removeEventListener("scroll", onScroll); io.disconnect(); };
  }, []);
  // Échap ferme le menu mobile, où que soit le focus
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [open]);

  const items = NAV.map((n) => ({ name: n.label, link: n.href, active: active === n.href }));
  const logo = (
    <Link href="/site" aria-label="Sentinelle, accueil" translate="no" className="relative z-20 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-700">
      <Logo className="[&_img]:h-8 [&_span]:text-xl" />
    </Link>
  );

  return (
    <MotionConfig reducedMotion="user">
      {/* En haut de page : barre blanche pleine largeur ; au défilement, seule la pilule reste visible */}
      <Navbar className="group/nav bg-white transition-colors duration-200 data-[scrolled=true]:bg-transparent">
        {/* Même largeur et mêmes marges que le contenu (max-w-6xl, px-6) ; trois colonnes : liens au vrai centre */}
        <NavBody className="h-16 max-w-6xl gap-4 px-6 py-0 lg:grid lg:grid-cols-[1fr_auto_1fr]">
          <div className="justify-self-start">{logo}</div>
          {/* Liens dans le flux (et non en position absolue comme dans la bibliothèque) : ils ne peuvent plus chevaucher le logo ni les boutons */}
          <NavItems items={items} className="static inset-auto flex-none space-x-0 lg:space-x-0" />
          <div className="relative z-20 flex items-center gap-2 justify-self-end">
            <Link href="/login" className="group-data-[scrolled=true]/nav:hidden inline-flex h-10 items-center rounded-full px-3 text-sm font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700">Se connecter</Link>
            <HoverLink href="/signup" size="sm">Essayer gratuitement</HoverLink>
          </div>
        </NavBody>

        <MobileNav className="px-4">
          <MobileNavHeader className="h-14">
            <Link href="/site" aria-label="Sentinelle, accueil" translate="no" className="rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-700">
              <span className="flex items-center gap-2"><LogoMark className="h-7" /><span className="text-lg font-semibold text-brand-900">Sentinelle</span></span>
            </Link>
            <div className="flex items-center gap-1">
              <Link href="/login" className="inline-flex h-11 items-center rounded-full px-3 text-sm font-medium text-slate-700">Se connecter</Link>
              <MobileNavToggle isOpen={open} onClick={() => setOpen(!open)} controls="menu-mobile" />
            </div>
          </MobileNavHeader>
          <MobileNavMenu id="menu-mobile" isOpen={open} onClose={() => setOpen(false)}>
            <nav aria-label="Menu" className="flex w-full flex-col">
              {items.map((it) => (
                <a
                  key={it.link}
                  href={it.link}
                  onClick={() => setOpen(false)}
                  aria-current={it.active ? "true" : undefined}
                  className={cn("flex min-h-11 items-center rounded-md px-2 text-base", it.active ? "font-semibold text-brand-800" : "text-slate-700")}
                >
                  {it.name}
                </a>
              ))}
            </nav>
            <HoverLink href="/signup" className="w-full">Essayer gratuitement</HoverLink>
          </MobileNavMenu>
        </MobileNav>
      </Navbar>

      {/* Mobile : l'action principale reste à portée de pouce, une fois le haut de page dépassé */}
      <div
        aria-hidden={!pastHero || undefined}
        inert={!pastHero}
        className={cn(
          "fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur transition-[transform,opacity] duration-300 ease-out motion-reduce:transition-none sm:hidden",
          pastHero ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-full opacity-0",
        )}
      >
        <HoverLink href="/signup" className="w-full">Essayer gratuitement</HoverLink>
      </div>
    </MotionConfig>
  );
}
