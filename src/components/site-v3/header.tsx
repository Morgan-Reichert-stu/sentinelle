"use client";

import Link from "next/link";
import { Menu } from "lucide-react";
import { NavigationMenu, NavigationMenuItem, NavigationMenuLink, NavigationMenuList } from "@/components/ui/navigation-menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { buttonVariants } from "@/components/ui/button";
import { Logo } from "@/components/logo";
import { cn } from "@/lib/utils";

/** En-tête : shadcn/ui Navigation Menu (bureau) et Sheet (mobile). Quatre liens, deux actions. */
export const NAV = [
  { href: "#comment", label: "Comment ça marche" },
  { href: "#reseau", label: "Le réseau" },
  { href: "#pour-qui", label: "Pour qui" },
  { href: "#questions", label: "Questions" },
];

export function V3Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/70 bg-[#FAFAF7]/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-5">
        <Link href="/site/apercu" aria-label="Sentinelle, accueil" className="shrink-0">
          <Logo className="[&_img]:h-8 [&_span]:text-xl" />
        </Link>
        <NavigationMenu className="hidden lg:flex">
          <NavigationMenuList>
            {NAV.map((n) => (
              <NavigationMenuItem key={n.href}>
                <NavigationMenuLink href={n.href} className="px-3 text-sm text-slate-700 hover:text-[#0B1B3F]">{n.label}</NavigationMenuLink>
              </NavigationMenuItem>
            ))}
          </NavigationMenuList>
        </NavigationMenu>
        <div className="ml-auto hidden items-center gap-2 sm:flex">
          <Link href="/login" className={cn(buttonVariants({ variant: "ghost" }), "h-10 px-4 text-slate-700")}>Se connecter</Link>
          <Link href="/signup" className={cn(buttonVariants(), "h-10 bg-[#1A56CF] px-4 text-white hover:bg-[#1546AB]")}>Mon entreprise veut être protégée</Link>
        </div>
        <Sheet>
          <SheetTrigger className={cn(buttonVariants({ variant: "ghost", size: "icon" }), "ml-auto sm:ml-0 lg:hidden")} aria-label="Ouvrir le menu">
            <Menu className="size-5" />
          </SheetTrigger>
          <SheetContent side="right" className="w-80 bg-[#FAFAF7]">
            <SheetHeader><SheetTitle>Menu</SheetTitle></SheetHeader>
            <nav aria-label="Menu principal" className="flex flex-col gap-1 px-4">
              {NAV.map((n) => (
                <a key={n.href} href={n.href} className="rounded-lg px-3 py-3 text-base text-slate-800 hover:bg-white">{n.label}</a>
              ))}
              <Separator className="my-3" />
              <Link href="/login" className={cn(buttonVariants({ variant: "outline" }), "h-11")}>Se connecter</Link>
              <Link href="/signup" className={cn(buttonVariants(), "mt-2 h-11 bg-[#1A56CF] text-white hover:bg-[#1546AB]")}>Mon entreprise veut être protégée</Link>
            </nav>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
