"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Activity, BadgeCheck, Bell, BarChart3, Bug, Building2, CalendarClock, CheckCheck, ChevronDown, ChevronRight, ClipboardList, Clock, Cpu, Database,
  Download, Eye, FileText, Fingerprint, Flag, GitMerge, HeartPulse, Home, KeyRound, ListChecks, Lock, LogOut, Megaphone, Menu, Power, Radio, Scale,
  Search, Shield, SlidersHorizontal, Sparkles, Ticket, UserCircle2, Users, UsersRound, X, Zap,
} from "lucide-react";
import type { IconKey, Module } from "./modules";

const ICONS: Record<IconKey, typeof Activity> = {
  home: Home, building: Building2, users: Users, badge: BadgeCheck, clock: Clock, merge: GitMerge,
  ticket: Ticket, calendar: CalendarClock, template: FileText,
  flag: Flag, database: Database, bell: Bell, scale: Scale, sliders: SlidersHorizontal,
  megaphone: Megaphone, poll: ClipboardList, sparkles: Sparkles, signal: Radio,
  chart: BarChart3, list: ListChecks, cpu: Cpu, eye: Eye,
  shield: Shield, lock: Lock, download: Download,
  bug: Bug, heart: HeartPulse, power: Power,
  team: UsersRound, key: KeyRound, check: CheckCheck, fingerprint: Fingerprint,
};

/** L'outil actif : l'adresse la plus précise qui correspond (chemin + onglet ?tab= éventuel). */
function useActive(modules: Module[]) {
  const pathname = usePathname();
  const params = useSearchParams();
  let best: { href: string; score: number } | null = null;
  for (const m of modules)
    for (const t of m.tools) {
      const [path, query] = t.href.split("?");
      const tab = query ? new URLSearchParams(query).get("tab") : null;
      const pathOk = path === "/admin" ? pathname === "/admin" : pathname === path || pathname.startsWith(`${path}/`);
      if (!pathOk) continue;
      if (tab && (params.get("tab") ?? "securite") !== tab) continue;
      const score = path.length + (tab ? 1 : 0);
      if (!best || score > best.score) best = { href: t.href, score };
    }
  const href = best?.href ?? null;
  const module = modules.find((m) => m.tools.some((t) => t.href === href)) ?? null;
  const tool = module?.tools.find((t) => t.href === href) ?? null;
  return { module, tool };
}

/** Ferme un <details> au clic extérieur et avec Échap. */
function useCloseOutside(ref: React.RefObject<HTMLDetailsElement | null>) {
  useEffect(() => {
    const close = (e: Event) => {
      const el = ref.current;
      if (!el?.open) return;
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !el.contains(e.target as Node)) el.open = false;
    };
    document.addEventListener("click", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("click", close);
      document.removeEventListener("keydown", close);
    };
  }, [ref]);
}

/** Menu déroulant (sous-options d'un bouton), utilisable dans toutes les pages de la console. */
export function Dropdown({ label, children, align = "right", icon, variant = "outline" }: { label: ReactNode; children: ReactNode; align?: "left" | "right"; icon?: ReactNode; variant?: "outline" | "primary" }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useCloseOutside(ref);
  return (
    <details ref={ref} className="relative">
      <summary
        className={`inline-flex h-9 cursor-pointer list-none items-center gap-1.5 rounded-full px-4 text-sm font-medium [&::-webkit-details-marker]:hidden ${
          variant === "primary" ? "bg-[#1a56cf] text-white hover:bg-[#1647ad]" : "border border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
        }`}
      >
        {icon}
        {label}
        <ChevronDown aria-hidden className="h-4 w-4 opacity-70" />
      </summary>
      <div className={`absolute z-30 mt-2 min-w-64 border border-slate-200 bg-white p-1.5 text-sm shadow-lg ${align === "right" ? "right-0" : "left-0"}`}>{children}</div>
    </details>
  );
}

/** Entrée de la barre de navigation : lien simple, ou menu déroulant listant les outils de l'espace avec leur description. */
function NavEntry({ module, active }: { module: Module; active: boolean }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useCloseOutside(ref);
  const base = `inline-flex h-12 items-center gap-1 border-b-2 px-3 text-[15px] ${active ? "border-[#1a56cf] font-semibold text-[#1a56cf]" : "border-transparent text-slate-800 hover:bg-slate-50"}`;
  if (module.tools.length === 1)
    return (
      <Link href={module.tools[0].href} className={base} aria-current={active ? "page" : undefined}>
        {module.label}
      </Link>
    );
  return (
    <details ref={ref} className="relative">
      <summary className={`${base} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
        {module.label}
        <ChevronDown aria-hidden className="h-4 w-4 opacity-60" />
      </summary>
      <div className="absolute left-0 z-30 w-[26rem] border border-slate-200 bg-white p-4 shadow-lg">
        <p className="mb-3 text-xs text-slate-500">{module.description}</p>
        <ul className="space-y-1">
          {module.tools.map((t) => {
            const Icon = ICONS[t.icon];
            return (
              <li key={t.href}>
                <Link href={t.href} onClick={() => ref.current && (ref.current.open = false)} className="flex gap-3 p-2 hover:bg-slate-50">
                  <Icon aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-[#1a56cf]" />
                  <span>
                    <span className="block text-sm font-medium text-slate-900">{t.label}</span>
                    <span className="block text-xs text-slate-500">{t.description}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </details>
  );
}

/** Menu latéral : mon niveau (repliable) puis les outils de l'espace courant. */
function SideMenu({ modules, user, onNavigate }: { modules: Module[]; user: { role: string }; onNavigate?: () => void }) {
  const { module, tool } = useActive(modules);
  const current = module ?? modules[0];
  const [me, setMe] = useState(false);
  return (
    <div>
      <button type="button" onClick={() => setMe(!me)} aria-expanded={me} className="flex w-full items-center gap-3 border-b border-slate-200 px-4 py-3.5 text-left text-[15px] text-slate-900 hover:bg-white/60">
        <UserCircle2 aria-hidden className="h-6 w-6 text-slate-500" />
        <span className="flex-1">Mon accès<span className="block text-xs text-slate-500">{user.role}</span></span>
        <ChevronDown aria-hidden className={`h-4 w-4 transition-transform ${me ? "rotate-180" : ""}`} />
      </button>
      {me && (
        <ul className="border-b border-slate-200 py-2 text-sm">
          <li><Link onClick={onNavigate} href="/admin/droits" className="block px-6 py-2 text-slate-700 hover:bg-white">Mes droits et mon niveau</Link></li>
          <li><Link onClick={onNavigate} href="/admin/permanences" className="block px-6 py-2 text-slate-700 hover:bg-white">Ma permanence</Link></li>
          <li><Link onClick={onNavigate} href="/admin/tickets?vue=moi" className="block px-6 py-2 text-slate-700 hover:bg-white">Mes tickets</Link></li>
        </ul>
      )}
      <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3.5 text-[15px] font-medium text-slate-900">
        <span aria-hidden className="grid h-6 w-6 place-items-center bg-white text-[11px] font-bold text-[#1a56cf] ring-1 ring-slate-200">{current.label[0]}</span>
        {current.label}
      </div>
      <nav aria-label={`Outils : ${current.label}`} className="px-2 py-3">
        <ul className="space-y-0.5">
          {current.tools.map((t) => {
            const Icon = ICONS[t.icon];
            const on = tool?.href === t.href;
            return (
              <li key={t.href}>
                <Link
                  href={t.href}
                  onClick={onNavigate}
                  aria-current={on ? "page" : undefined}
                  className={`flex items-center gap-3 px-3 py-2.5 text-[15px] ${on ? "bg-white font-semibold text-slate-950 shadow-[inset_3px_0_0_#1a56cf]" : "text-slate-700 hover:bg-white/70"}`}
                >
                  <Icon aria-hidden className="h-4 w-4 shrink-0 text-slate-600" />
                  {t.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <p className="px-5 pb-4 text-xs leading-relaxed text-slate-500">{current.description}</p>
    </div>
  );
}

export function StaffShell({
  modules,
  quickActions,
  user,
  env,
  logout,
  children,
}: {
  modules: Module[];
  quickActions: { href: string; label: string; hint: string }[];
  user: { email: string; role: string };
  env: "production" | "preview" | "local";
  logout: () => Promise<void>;
  children: ReactNode;
}) {
  const [mobile, setMobile] = useState(false);
  const { module, tool } = useActive(modules);
  const envLabel = { production: "Production", preview: "Préproduction", local: "Développement local" }[env];

  return (
    <div className="min-h-dvh bg-[#f6f6f6] font-sans text-slate-900">
      <a href="#contenu" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:bg-white focus:px-3 focus:py-2">
        Aller au contenu
      </a>

      {/* En-tête */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[110rem] flex-wrap items-center gap-4 px-4 py-4 lg:px-8">
          <button type="button" className="p-2 text-slate-700 lg:hidden" aria-label="Ouvrir le menu" onClick={() => setMobile(true)}>
            <Menu className="h-5 w-5" />
          </button>
          <Link href="/admin" className="flex items-center gap-3">
            <span aria-hidden className="grid h-10 w-10 place-items-center bg-[#0d2556] font-heading text-lg font-bold text-white">S</span>
            <span>
              <span className="block font-heading text-xl font-bold leading-tight text-[#0d2556]">Sentinelle</span>
              <span className="block text-xs text-slate-500">Console d&apos;équipe · usage interne</span>
            </span>
          </Link>
          <span className={`hidden px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide sm:inline ${env === "production" ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-800"}`}>{envLabel}</span>
          <div className="ml-auto flex flex-col items-end gap-3">
            <div className="flex items-center gap-5 text-sm">
              <span className="hidden items-center gap-1.5 text-[#1a56cf] sm:flex">
                <UserCircle2 aria-hidden className="h-4 w-4" /> {user.email}
              </span>
              <form action={logout}>
                <button className="flex items-center gap-1.5 text-[#1a56cf] hover:underline">
                  <LogOut aria-hidden className="h-4 w-4" /> Se déconnecter
                </button>
              </form>
            </div>
            <form action="/admin/reseau" role="search" className="hidden w-[22rem] sm:flex">
              <label htmlFor="console-search" className="sr-only">Rechercher une entreprise</label>
              <input
                id="console-search"
                name="q"
                placeholder="Entreprise : nom, SIREN, domaine"
                className="h-10 flex-1 border-0 border-b-2 border-[#0d2556] bg-slate-100 px-3 text-sm placeholder:italic placeholder:text-slate-500 focus:outline-2 focus:outline-offset-2 focus:outline-[#1a56cf]"
              />
              <button aria-label="Rechercher" className="grid h-10 w-10 place-items-center bg-[#1a56cf] text-white hover:bg-[#1647ad]">
                <Search aria-hidden className="h-5 w-5" />
              </button>
            </form>
          </div>
        </div>

        {/* Navigation principale */}
        <div className="hidden border-t border-slate-200 lg:block">
          <div className="mx-auto flex max-w-[110rem] items-center px-5">
            <nav aria-label="Espaces de la console" className="flex flex-1 flex-wrap items-center">
              {modules.map((m) => (
                <NavEntry key={m.key} module={m} active={module?.key === m.key} />
              ))}
            </nav>
            {quickActions.length > 0 && (
              <Dropdown label="Agir" icon={<Zap aria-hidden className="h-4 w-4" />}>
                {quickActions.map((a) => (
                  <Link key={a.href} href={a.href} className="block px-3 py-2 hover:bg-slate-50">
                    <span className="block font-medium text-slate-900">{a.label}</span>
                    <span className="block text-xs text-slate-500">{a.hint}</span>
                  </Link>
                ))}
              </Dropdown>
            )}
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-[110rem]">
        <aside className="hidden w-72 shrink-0 border-r border-slate-200 lg:block">
          <SideMenu modules={modules} user={user} />
        </aside>
        <main id="contenu" tabIndex={-1} className="min-w-0 flex-1 px-4 py-6 lg:px-10 lg:py-8">
          {module && tool && (
            <nav aria-label="Fil d'Ariane" className="mb-4 flex flex-wrap items-center gap-2 text-[13px] text-slate-600">
              <Link href="/admin" className="underline underline-offset-4 hover:text-slate-900">Console</Link>
              {module.key !== "home" && (
                <>
                  <ChevronRight aria-hidden className="h-3.5 w-3.5" />
                  <Link href={module.tools[0].href} className="underline underline-offset-4 hover:text-slate-900">{module.label}</Link>
                </>
              )}
              <ChevronRight aria-hidden className="h-3.5 w-3.5" />
              <span className="font-medium text-slate-900" aria-current="page">{tool.label}</span>
            </nav>
          )}
          {children}
        </main>
      </div>

      {/* Menu mobile */}
      {mobile && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu de la console">
          <button type="button" aria-label="Fermer le menu" className="absolute inset-0 bg-slate-900/30" onClick={() => setMobile(false)} />
          <div className="absolute inset-y-0 left-0 w-80 overflow-y-auto bg-[#f6f6f6] shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 bg-white p-4">
              <p className="font-heading font-bold text-[#0d2556]">Console d&apos;équipe</p>
              <button type="button" aria-label="Fermer le menu" className="p-2" onClick={() => setMobile(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav aria-label="Espaces de la console" className="border-b border-slate-200 bg-white p-2">
              {modules.map((m) => (
                <Link key={m.key} href={m.tools[0].href} onClick={() => setMobile(false)} className={`block px-3 py-2 text-sm ${module?.key === m.key ? "font-semibold text-[#1a56cf]" : "text-slate-800"}`}>
                  {m.label}
                </Link>
              ))}
            </nav>
            <SideMenu modules={modules} user={user} onNavigate={() => setMobile(false)} />
          </div>
        </div>
      )}
    </div>
  );
}
