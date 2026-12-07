import type { Metadata } from "next";
import { requireStaff } from "@/core/staff/staff";
import { can, STAFF_ROLE_LABELS, type StaffPermission } from "@/core/staff/permissions";
import { maskEmail } from "@/core/staff/db";
import { StaffNav, type NavItem } from "./_ui/nav";

/**
 * Console de l'équipe Sentinelle. Jamais indexée, jamais mise en cache (rendu dynamique : Cache-Control no-store).
 * Chaque page revérifie elle-même l'accès (requireStaff) : la mise en page ne fait qu'afficher le menu.
 */
export const metadata: Metadata = {
  title: { default: "Console d'équipe", template: "%s · Console d'équipe" },
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};
export const dynamic = "force-dynamic";
export const revalidate = 0;
export const fetchCache = "force-no-store";

const NAV: (NavItem & { permission: StaffPermission })[] = [
  { href: "/admin", label: "Vue d'ensemble", group: "Pilotage", permission: "overview.read" },
  { href: "/admin/reseau", label: "Réseau", group: "Pilotage", permission: "orgs.read" },
  { href: "/admin/membres", label: "Membres", group: "Pilotage", permission: "members.read" },
  { href: "/admin/partenaires", label: "Partenaires à agréer", group: "Pilotage", permission: "partners.review" },
  { href: "/admin/liste-attente", label: "Liste d'attente", group: "Pilotage", permission: "waitlist.read" },
  { href: "/admin/alertes", label: "Alertes", group: "Pilotage", permission: "alerts.read" },
  { href: "/admin/moderation", label: "Modération", group: "Modération", permission: "moderation.read" },
  { href: "/admin/menaces", label: "Base de menaces", group: "Modération", permission: "threats.read" },
  { href: "/admin/validations", label: "Doubles validations", group: "Modération", permission: "pending.approve" },
  { href: "/admin/bugs", label: "Signalements de bugs", group: "Support", permission: "bugs.read" },
  { href: "/admin/logs", label: "Journaux", group: "Support", permission: "logs.read" },
  { href: "/admin/sante", label: "Santé du système", group: "Support", permission: "health.read" },
  { href: "/admin/annonces", label: "Annonces", group: "Maintenance", permission: "announcements.manage" },
  { href: "/admin/fonctions", label: "Fonctions et coupe-circuits", group: "Maintenance", permission: "features.manage" },
  { href: "/admin/equipe", label: "Équipe Sentinelle", group: "Maintenance", permission: "staff.manage" },
];

export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const staff = await requireStaff("overview.read", "/admin", { skipIdle: true });
  const items = NAV.filter((n) => can(staff.role, n.permission)).map(({ href, label, group }) => ({ href, label, group }));

  return (
    <div className="flex min-h-dvh bg-slate-50 font-sans text-slate-900">
      <a href="#contenu" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:text-[#0d2556]">
        Aller au contenu
      </a>
      <aside className="hidden w-64 shrink-0 flex-col bg-[#0d2556] px-3 py-5 text-white md:flex">
        <div className="mb-6 px-3">
          <p className="font-heading text-lg font-bold">Sentinelle</p>
          <p className="text-xs text-white/60">Console d&apos;équipe — usage interne</p>
        </div>
        <StaffNav items={items} />
        <div className="mt-auto px-3 pt-6 text-xs text-white/70">
          <p>{maskEmail(staff.email)}</p>
          <p className="font-semibold text-white">{STAFF_ROLE_LABELS[staff.role]}</p>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 md:hidden">
          <p className="font-heading font-bold text-[#0d2556]">Console d&apos;équipe</p>
          <details className="relative">
            <summary className="cursor-pointer rounded-md px-2 py-1 text-sm font-semibold text-[#1a56cf]">Menu</summary>
            <div className="absolute right-0 z-20 mt-2 w-64 rounded-lg bg-[#0d2556] p-3 shadow-xl">
              <StaffNav items={items} />
            </div>
          </details>
        </header>
        <main id="contenu" tabIndex={-1} className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 md:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
