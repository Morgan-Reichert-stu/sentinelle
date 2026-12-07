"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MotionConfig } from "motion/react";
import { Logo, LogoMark } from "@/components/logo";
import { HoverLink } from "@/components/site/hover-link";
import { ChevronDown } from "lucide-react";
import { MobileNav, MobileNavHeader, MobileNavMenu, MobileNavToggle, NavBody, Navbar } from "@/components/navs/aceternity-resizable-navbar";
import { cn } from "@/lib/utils";

/** Navigation du site : trois menus et Tarifs (section de l'accueil). Une seule source pour la barre et le menu mobile. */
type Item = { href: string; label: string; text?: string };
const MENUS: { label: string; items: Item[] }[] = [
  { label: "Produit", items: [
    { href: "/comment-ca-marche", label: "Comment ça marche", text: "De l'inscription à l'alerte, étape par étape" },
    { href: "/connecteurs", label: "Connecteurs et API", text: "Ce qui se branche déjà, ce qui se construit" },
    { href: "/securite", label: "Sécurité et données", text: "Comment vos comptes et vos données sont protégés" },
    { href: "/nouveautes", label: "Nouveautés", text: "Ce qui a changé récemment" },
  ] },
  { label: "Pour qui", items: [
    { href: "/site", label: "Votre entreprise", text: "TPE et PME : gratuit, protection comprise" },
    { href: "/partenaires-reseau#cabinets", label: "Experts-comptables", text: "Équipez et reliez votre portefeuille" },
    { href: "/partenaires-reseau#banques", label: "Banques et assureurs", text: "Certifiez et protégez vos clients pros" },
    { href: "/signup/partenaire", label: "Équiper mes clients", text: "Candidature des banques, cabinets et assureurs" },
  ] },
  { label: "Ressources", items: [
    { href: "/guide", label: "Que faire si… ?", text: "Les bons réflexes, situation par situation" },
    { href: "/observatoire", label: "Observatoire de la fraude", text: "Les chiffres officiels et les arnaques du moment" },
    { href: "/questions", label: "Questions fréquentes", text: "Qui paie, que lisez-vous, que se passe-t-il si…" },
  ] },
];

/** Menu déroulant accessible : bouton (aria-expanded), Échap, clic à l'extérieur, flèches non requises. */
function Dropdown({ label, items, pathname }: { label: string; items: Item[]; pathname: string | null }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const hoverOpened = useRef(false);
  const id = useId();
  const active = items.some((i) => i.href !== "/site" && pathname?.startsWith(i.href.split("#")[0]));
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); ref.current?.querySelector("button")?.focus(); } };
    addEventListener("mousedown", onDown); addEventListener("keydown", onKey);
    return () => { removeEventListener("mousedown", onDown); removeEventListener("keydown", onKey); };
  }, [open]);
  return (
    <div ref={ref} className="relative" onMouseLeave={() => setOpen(false)} onBlur={(e) => { if (!ref.current?.contains(e.relatedTarget as Node)) setOpen(false); }}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => (hoverOpened.current ? true : !o))} /* clavier et toucher : bascule ; souris : le survol l'a déjà ouvert */
        onPointerEnter={(e) => { if (e.pointerType === "mouse") { hoverOpened.current = true; setOpen(true); } }}
        onPointerLeave={() => { hoverOpened.current = false; }}
        className={cn("flex items-center gap-1 whitespace-nowrap rounded-full px-3 py-2 text-sm font-medium transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 xl:px-4", active ? "text-brand-800" : "text-slate-700")}
      >
        {label}
        <ChevronDown aria-hidden className={cn("h-4 w-4 transition-transform motion-reduce:transition-none", open && "rotate-180")} />
      </button>
      <div id={id} hidden={!open} className="absolute left-1/2 top-full z-50 w-[22rem] -translate-x-1/2 pt-2">
        <ul className="rounded-2xl border border-slate-200 bg-white p-2 shadow-[0_18px_40px_-16px_rgba(13,37,86,0.35)]">
          {items.map((i) => (
            <li key={i.href}>
              <Link href={i.href} onClick={() => setOpen(false)} aria-current={pathname === i.href ? "page" : undefined} className="block rounded-xl px-3 py-2.5 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-700">
                <span className="block text-sm font-semibold text-slate-900">{i.label}</span>
                {i.text && <span className="block text-sm text-slate-600">{i.text}</span>}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/**
 * En-tête du site : « Resizable Navbar » d'Aceternity UI. Pleine largeur en haut de page (barre blanche),
 * puis pilule flottante au défilement. Lien actif : la page en cours, ou la section Tarifs quand elle est à l'écran sur l'accueil.
 * Sur mobile : menu repliable, et un bouton fixe en bas qui n'apparaît qu'une fois le haut de page dépassé.
 * Les animations suivent le réglage « réduire les animations » du système (MotionConfig).
 */
export function SiteHeader() {
  const pathname = usePathname();
  const [pastHero, setPastHero] = useState(false);
  const [onPricing, setOnPricing] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onScroll = () => setPastHero(window.scrollY > 520);
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    // Sur l'accueil, « Tarifs » est actif quand sa section occupe le milieu de l'écran
    const el = document.getElementById("tarifs");
    const io = el ? new IntersectionObserver(([e]) => setOnPricing(e.isIntersecting), { rootMargin: "-45% 0px -50% 0px" }) : null;
    if (el) io!.observe(el);
    return () => { removeEventListener("scroll", onScroll); io?.disconnect(); };
  }, [pathname]);
  // Échap ferme le menu mobile, où que soit le focus
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); document.querySelector<HTMLButtonElement>('[aria-controls="menu-mobile"]')?.focus(); } };
    addEventListener("keydown", onKey);
    // Menu ouvert : le contenu derrière le voile n'est plus atteignable au clavier ni par les lecteurs d'écran
    const behind = [document.getElementById("contenu"), ...document.querySelectorAll("body footer")].filter((el): el is HTMLElement => !!el);
    behind.forEach((el) => { el.inert = true; });
    return () => {
      removeEventListener("keydown", onKey);
      behind.forEach((el) => { el.inert = false; });
    };
  }, [open]);

  const logo = (
    <Link href="/site" aria-label="Sentinelle, accueil" translate="no" className="relative z-20 inline-flex min-h-11 items-center rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-700">
      <Logo className="[&_img]:h-8 [&_span]:text-xl" />
    </Link>
  );

  return (
    <MotionConfig reducedMotion="user">
      <header>
      {/* En haut de page : barre blanche pleine largeur ; au défilement, seule la pilule reste visible */}
      <Navbar className="group/nav bg-white transition-colors duration-200 data-[scrolled=true]:bg-transparent">
        {/* Même largeur et mêmes marges que le contenu (max-w-6xl, px-6) ; trois colonnes : liens au vrai centre */}
        <NavBody className="h-16 max-w-6xl gap-4 px-6 py-0 lg:grid lg:grid-cols-[1fr_auto_1fr]">
          <div className="justify-self-start">{logo}</div>
          {/* Liens dans le flux (et non en position absolue comme dans la bibliothèque) : ils ne peuvent plus chevaucher le logo ni les boutons */}
          <nav aria-label="Navigation principale" className="flex items-center">
            {MENUS.map((m) => <Dropdown key={m.label} label={m.label} items={m.items} pathname={pathname} />)}
            <Link href="/site#tarifs" aria-current={onPricing ? "true" : undefined} className={cn("whitespace-nowrap rounded-full px-3 py-2 text-sm font-medium hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 xl:px-4", onPricing ? "text-brand-800" : "text-slate-700")}>Tarifs</Link>
          </nav>
          <div className="relative z-20 flex items-center gap-2 justify-self-end">
            <Link href="/login" className="hidden whitespace-nowrap xl:inline-flex group-data-[scrolled=true]/nav:hidden h-10 items-center rounded-full px-3 text-sm font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700">Se connecter</Link>
            <HoverLink href="/signup" size="sm" className="whitespace-nowrap">Mon entreprise veut être protégée</HoverLink>
          </div>
        </NavBody>

        <MobileNav className="px-4">
          <MobileNavHeader className="h-14">
            <Link href="/site" aria-label="Sentinelle, accueil" translate="no" className="inline-flex min-h-11 items-center rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-700">
              <span className="flex items-center gap-2"><LogoMark className="h-7" /><span className="text-lg font-semibold text-brand-900">Sentinelle</span></span>
            </Link>
            <div className="flex items-center gap-1">
              <Link href="/login" className="inline-flex h-11 items-center rounded-full px-3 text-sm font-medium text-slate-700">Se connecter</Link>
              <MobileNavToggle isOpen={open} onClick={() => setOpen(!open)} controls={open ? "menu-mobile" : undefined} />
            </div>
          </MobileNavHeader>
          <MobileNavMenu id="menu-mobile" isOpen={open} onClose={() => setOpen(false)}>
            <nav aria-label="Menu" className="flex max-h-[70vh] w-full flex-col gap-4 overflow-y-auto overscroll-contain">
              {MENUS.map((m) => (
                <div key={m.label}>
                  <p className="px-2 text-sm font-semibold text-slate-600">{m.label}</p>
                  {m.items.map((it) => (
                    <Link key={it.href} href={it.href} onClick={() => setOpen(false)} aria-current={pathname === it.href ? "page" : undefined} className={cn("flex min-h-11 items-center rounded-md px-2 text-base", pathname === it.href ? "font-semibold text-brand-800" : "text-slate-800")}>
                      {it.label}
                    </Link>
                  ))}
                </div>
              ))}
              <Link href="/site#tarifs" onClick={() => setOpen(false)} className="flex min-h-11 items-center rounded-md px-2 text-base text-slate-800">Tarifs</Link>
            </nav>
            <HoverLink href="/signup" className="w-full">Mon entreprise veut être protégée</HoverLink>
            <Link href="/signup/partenaire" onClick={() => setOpen(false)} className="flex min-h-11 w-full items-center justify-center rounded-full text-sm font-medium text-brand-800 ring-1 ring-brand-200">Équiper mes clients</Link>
          </MobileNavMenu>
        </MobileNav>
      </Navbar>
      </header>

      {/* Mobile : l'action principale reste à portée de pouce, une fois le haut de page dépassé */}
      <div
        aria-hidden={!pastHero || undefined}
        inert={!pastHero}
        className={cn(
          "fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur transition-[transform,opacity] duration-300 ease-out motion-reduce:transition-none sm:hidden",
          pastHero ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-full opacity-0",
        )}
      >
        <HoverLink href="/signup" className="w-full">Mon entreprise veut être protégée</HoverLink>
      </div>
    </MotionConfig>
  );
}
