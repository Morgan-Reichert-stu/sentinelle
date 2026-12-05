import { getSession } from "@/core/auth/session";
import { can, ROLE_LABELS } from "@/core/auth/permissions";
import { MODULES } from "@/core/modules/registry";
import { createClient } from "@/lib/supabase/server";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { TopBar } from "@/components/layout/top-bar";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  const supabase = await createClient();
  const modules = MODULES.filter((m) => !m.permission || can(session.member.role, m.permission));
  const org = session.organization.id;

  const [{ count: openAlerts }, { count: pendingRequests }] = await Promise.all([
    supabase.from("alerts").select("*", { count: "exact", head: true }).eq("organization_id", org).eq("status", "open"),
    supabase.from("verification_requests").select("*", { count: "exact", head: true }).eq("target_org_id", org).eq("status", "pending"),
  ]);

  return (
    <div className="flex h-screen flex-col overflow-hidden">
      <TopBar
        name={session.member.fullName}
        orgName={session.organization.name}
        roleLabel={ROLE_LABELS[session.member.role]}
        protectedOk={!openAlerts}
        email={session.email}
      />
      <div className="flex min-h-0 flex-1">
        <aside className="hidden w-64 shrink-0 flex-col pb-4 pt-2 lg:flex">
          <SidebarNav modules={modules} badges={{ alerts: openAlerts ?? 0, network: pendingRequests ?? 0 }} />
        </aside>
        <main className="min-w-0 flex-1 overflow-hidden pb-3 pr-3">
          <div className="h-full overflow-y-auto rounded-2xl bg-white">{children}</div>
        </main>
      </div>
    </div>
  );
}
