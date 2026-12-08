import type { Metadata } from "next";
import { Suspense } from "react";
import { requireStaff } from "@/core/staff/staff";
import { can, STAFF_ROLE_LABELS } from "@/core/staff/permissions";
import { maskEmail } from "@/core/staff/db";
import { logout } from "@/app/(auth)/actions";
import { MODULES, QUICK_ACTIONS } from "./_ui/modules";
import { StaffShell } from "./_ui/shell";

/**
 * Console de l'équipe Sentinelle. Jamais indexée, jamais mise en cache (rendu dynamique : Cache-Control no-store).
 * Chaque page revérifie elle-même l'accès (requireStaff) : la mise en page ne fait qu'afficher le menu,
 * filtré selon les droits du membre (src/core/staff/permissions.ts, organisation dans _ui/modules.ts).
 */
export const metadata: Metadata = {
  title: { default: "Console d'équipe", template: "%s · Console d'équipe" },
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};
export const dynamic = "force-dynamic";
export const revalidate = 0;
export const fetchCache = "force-no-store";

export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const staff = await requireStaff("overview.read", "/admin", { skipIdle: true });
  const modules = MODULES.map((m) => ({ ...m, tools: m.tools.filter((t) => can(staff.role, t.permission)) })).filter((m) => m.tools.length > 0);
  const quickActions = QUICK_ACTIONS.filter((a) => can(staff.role, a.permission)).map(({ href, label, hint }) => ({ href, label, hint }));
  const env = process.env.VERCEL_ENV === "production" ? "production" : process.env.VERCEL_ENV === "preview" ? "preview" : "local";

  return (
    <Suspense>
      <StaffShell modules={modules} quickActions={quickActions} user={{ email: maskEmail(staff.email), role: STAFF_ROLE_LABELS[staff.role] }} env={env} logout={logout}>
        {children}
      </StaffShell>
    </Suspense>
  );
}
