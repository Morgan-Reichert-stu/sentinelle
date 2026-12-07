"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { BookOpen, CircleHelp, Home, Network, Search, ShieldCheck, Tag } from "lucide-react";
import { Logo, LogoMark } from "@/components/logo";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@/components/navs/shadcn-navigation-menu";
import { MobileNav, MobileNavHeader, MobileNavMenu, MobileNavToggle, NavBody, NavItems, Navbar, NavbarButton } from "@/components/navs/aceternity-resizable-navbar";
import { FloatingNav } from "@/components/navs/aceternity-floating-navbar";
import { HoveredLink, Menu, MenuItem } from "@/components/navs/aceternity-navbar-menu";
import { Dock, DockIcon } from "@/components/navs/magicui-dock";
import PillNav from "@/components/navs/reactbits-pill-nav";
import GooeyNav from "@/components/navs/reactbits-gooey-nav";
import CardNav from "@/components/navs/reactbits-card-nav";
import StaggeredMenu from "@/components/navs/reactbits-staggered-menu";
import BubbleMenu from "@/components/navs/reactbits-bubble-menu";

/** Les liens du site, identiques dans chaque barre pour comparer à contenu égal. */
const LINKS = [
  { label: "Produit", href: "#preuves" },
  { label: "Comment ça marche", href: "#fonctionnement" },
  { label: "Réseau", href: "#reseau" },
  { label: "Tarifs", href: "#tarifs" },
  { label: "Guide", href: "/guide" },
];
const BRAND = "#0d2556";
const BRAND_LIGHT = "#5a8ae9";

function Frame({ n, lib, name, note, dark, height = 160, children }: { n: number; lib: string; name: string; note: string; dark?: boolean; height?: number; children: ReactNode }) {
  return (
    <section aria-labelledby={`nav-${n}`} className="space-y-3">
      <div className="flex flex-wrap items-baseline gap-x-3">
        <h2 id={`nav-${n}`} className="text-lg font-semibold text-slate-900">{n}. {name}</h2>
        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">{lib}</span>
        <p className="text-sm text-slate-600">{note}</p>
      </div>
      <div className={`relative overflow-hidden rounded-2xl border border-slate-200 ${dark ? "bg-brand-900" : "bg-slate-50"}`} style={{ height }}>
        {children}
      </div>
    </section>
  );
}

function ShadcnSample() {
  return (
    <div className="flex h-16 items-center gap-6 border-b border-slate-200 bg-white px-6">
      <Logo className="[&_img]:h-7 [&_span]:text-lg" />
      <NavigationMenu>
        <NavigationMenuList>
          <NavigationMenuItem>
            <NavigationMenuTrigger>Produit</NavigationMenuTrigger>
            <NavigationMenuContent>
              <ul className="grid w-[420px] gap-1 p-2">
                {[["Vérifier un RIB", "Avant de payer, en 10 secondes"], ["Registre des entreprises", "Identités certifiées, niveaux 1 à 4"], ["Protection", "Mails, IBAN, domaines sosies"]].map(([t, d]) => (
                  <li key={t}><NavigationMenuLink href="#"><span className="block font-medium text-slate-900">{t}</span><span className="block text-xs text-slate-500">{d}</span></NavigationMenuLink></li>
                ))}
              </ul>
            </NavigationMenuContent>
          </NavigationMenuItem>
          {LINKS.slice(1).map((l) => <NavigationMenuItem key={l.label}><NavigationMenuLink href={l.href} className="px-3 py-2 text-sm">{l.label}</NavigationMenuLink></NavigationMenuItem>)}
        </NavigationMenuList>
      </NavigationMenu>
      <a href="/signup" className="ml-auto inline-flex h-9 items-center rounded-md bg-brand-700 px-4 text-sm font-medium text-white">Essayer gratuitement</a>
    </div>
  );
}

function ResizableSample() {
  const [open, setOpen] = useState(false);
  return (
    <div className="h-full overflow-y-auto">
      <Navbar className="top-2">
        <NavBody>
          <Logo className="relative z-20 [&_img]:h-7 [&_span]:text-lg" />
          <NavItems items={LINKS.map((l) => ({ name: l.label, link: l.href }))} />
          <NavbarButton href="/signup" variant="dark" className="relative z-20 bg-brand-700">Essayer</NavbarButton>
        </NavBody>
        <MobileNav>
          <MobileNavHeader><LogoMark className="h-7" /><MobileNavToggle isOpen={open} onClick={() => setOpen(!open)} /></MobileNavHeader>
          <MobileNavMenu isOpen={open} onClose={() => setOpen(false)}>{LINKS.map((l) => <Link key={l.label} href={l.href}>{l.label}</Link>)}</MobileNavMenu>
        </MobileNav>
      </Navbar>
      <p className="px-6 pt-24 text-center text-sm text-slate-500">Faites défiler ce cadre : la barre se resserre en pilule après 100 px.</p>
      <div className="h-[600px]" />
    </div>
  );
}

function MenuSample() {
  const [active, setActive] = useState<string | null>(null);
  return (
    <div className="flex justify-center pt-6">
      <Menu setActive={setActive}>
        <MenuItem setActive={setActive} active={active} item="Produit">
          <div className="flex flex-col space-y-3 text-sm"><HoveredLink href="#essai">Vérifier un RIB</HoveredLink><HoveredLink href="#preuves">Registre</HoveredLink><HoveredLink href="#preuves">Protection</HoveredLink></div>
        </MenuItem>
        <MenuItem setActive={setActive} active={active} item="Réseau">
          <div className="flex flex-col space-y-3 text-sm"><HoveredLink href="#reseau">Experts-comptables</HoveredLink><HoveredLink href="#reseau">Banques</HoveredLink><HoveredLink href="#reseau">Assureurs</HoveredLink></div>
        </MenuItem>
        <MenuItem setActive={setActive} active={active} item="Tarifs">
          <div className="flex flex-col space-y-3 text-sm"><HoveredLink href="#tarifs">Gratuit</HoveredLink><HoveredLink href="#tarifs">Protection</HoveredLink></div>
        </MenuItem>
      </Menu>
    </div>
  );
}

function DockSample() {
  const items = [{ icon: Home, label: "Accueil" }, { icon: ShieldCheck, label: "Produit" }, { icon: Search, label: "Vérifier un RIB" }, { icon: Network, label: "Réseau" }, { icon: Tag, label: "Tarifs" }, { icon: BookOpen, label: "Guide" }, { icon: CircleHelp, label: "Aide" }];
  return (
    <div className="flex h-full items-end justify-center pb-6">
      <Dock className="border-white/15 bg-white/10">
        {items.map((it) => (
          <DockIcon key={it.label}><a href="#" aria-label={it.label} title={it.label} className="flex size-full items-center justify-center rounded-full text-white"><it.icon className="size-5" /></a></DockIcon>
        ))}
      </Dock>
    </div>
  );
}

export function NavSamples() {
  return (
    <div className="mt-10 space-y-14">
      <Frame n={1} lib="shadcn/ui" name="Navigation Menu (méga-menu)" note="Classique et sobre : menus déroulants détaillés, accessible au clavier (Base UI)." height={340}>
        <ShadcnSample />
      </Frame>

      <Frame n={2} lib="Aceternity UI" name="Resizable Navbar" note="Pleine largeur en haut, se resserre en pilule flottante au défilement." height={300}>
        <ResizableSample />
      </Frame>

      <Frame n={3} lib="Aceternity UI" name="Floating Navbar" note="Pilule centrée qui réapparaît quand on remonte la page (affichée ici en permanence)." dark height={140}>
        <FloatingNav alwaysVisible className="absolute! top-8!" navItems={LINKS.map((l) => ({ name: l.label, link: l.href }))} />
      </Frame>

      <Frame n={4} lib="Aceternity UI" name="Navbar Menu" note="Survol : un panneau animé s'ouvre sous chaque entrée." height={300}>
        <MenuSample />
      </Frame>

      <Frame n={5} lib="Magic UI" name="Dock" note="Barre d'icônes façon dock, grossissement au survol. Plutôt en complément (mobile, bas d'écran)." dark height={180}>
        <DockSample />
      </Frame>

      <Frame n={6} lib="React Bits" name="Pill Nav" note="Pilules avec remplissage au survol et indicateur de la section active." dark height={130}>
        <div className="flex h-full items-center justify-center px-4">
          <PillNav logo={<LogoMark inverted className="h-7" />} logoAlt="Sentinelle" items={LINKS} theme="dark" surface="glass" hoverEffect="fill" indicator="dot" highlightColor={BRAND_LIGHT} />
        </div>
      </Frame>

      <Frame n={7} lib="React Bits" name="Gooey Nav" note="Effet « liquide » et particules quand on change de lien. Très démonstratif." dark height={130}>
        <div className="flex h-full items-center justify-center"><GooeyNav items={LINKS} theme="dark" colors={[BRAND_LIGHT, "#8aaef1", "#ffffff"]} /></div>
      </Frame>

      <Frame n={8} lib="React Bits" name="Card Nav" note="Un bouton « Menu » déplie des cartes par thème : très lisible pour les visiteurs." height={380}>
        <div className="p-6">
          <CardNav
            logo={<Logo className="[&_img]:h-7 [&_span]:text-lg" />}
            theme="light"
            accentColor={BRAND}
            cta={{ label: "Essayer gratuitement", href: "/signup" }}
            items={[
              { label: "Produit", description: "Vérifier avant de payer", bgColor: BRAND, textColor: "#fff", links: [{ label: "Vérifier un RIB", href: "#essai" }, { label: "Protection", href: "#preuves" }] },
              { label: "Réseau", description: "Cabinets, banques, assureurs", bgColor: "#1546ab", textColor: "#fff", links: [{ label: "Le réseau", href: "#reseau" }, { label: "Partenaires", href: "#reseau" }] },
              { label: "Ressources", description: "Guide et tarifs", bgColor: "#e8eefc", textColor: BRAND, links: [{ label: "Guide", href: "/guide" }, { label: "Tarifs", href: "#tarifs" }] },
            ]}
          />
        </div>
      </Frame>

      <Frame n={9} lib="React Bits" name="Staggered Menu" note="Bouton menu qui ouvre un panneau plein écran, entrées en cascade. Original, plutôt mobile." height={460}>
        <StaggeredMenu
          isFixed={false}
          position="right"
          colors={["#5a8ae9", BRAND]}
          accentColor={BRAND_LIGHT}
          menuButtonColor={BRAND}
          openMenuButtonColor="#fff"
          items={LINKS.map((l) => ({ label: l.label, ariaLabel: l.label, link: l.href }))}
          displaySocials={false}
          logoUrl="/brand/sentinelle-mark.svg"
        />
      </Frame>

      <Frame n={10} lib="React Bits" name="Bubble Menu" note="Bulles qui s'ouvrent en grand au clic sur le menu : ludique, très visuel." height={460}>
        <BubbleMenu
          logo={<LogoMark className="h-7" />}
          menuBg="#ffffff"
          menuContentColor={BRAND}
          items={LINKS.map((l, i) => ({ label: l.label, href: l.href, ariaLabel: l.label, rotation: [-8, 8, 8, -8, 0][i], hoverStyles: { bgColor: i % 2 ? BRAND : BRAND_LIGHT, textColor: "#ffffff" } }))}
        />
      </Frame>
    </div>
  );
}
