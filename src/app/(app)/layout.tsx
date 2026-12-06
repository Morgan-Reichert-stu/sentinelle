import { getSession } from "@/core/auth/session";
import { can, ROLE_LABELS } from "@/core/auth/permissions";
import { MODULES } from "@/core/modules/registry";
import { getInbox } from "@/core/inbox";
import { createClient } from "@/lib/supabase/server";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { MobileTabBar } from "@/components/layout/mobile-tab-bar";
import { AssistantPanel } from "@/components/assistant/assistant-panel";
import { TopBar } from "@/components/layout/top-bar";
import { isSuperAdmin } from "@/core/admin/platform";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ApprovalProvider } from "@/components/approval/approval-provider";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  const supabase = await createClient();
  const modules = MODULES.filter((m) => (!m.permission || can(session.member.role, m.permission)) && (!m.kinds || m.kinds.includes(session.organization.kind)));
  const org = session.organization.id;

  const { mine: inboxCount } = await getInbox(session);
  const [{ count: openAlerts }, { data: partners }, { data: alertList }] = await Promise.all([
    supabase.from("alerts").select("*", { count: "exact", head: true }).eq("organization_id", org).eq("status", "open"),
    supabase.from("counterparties").select("id, name, kind").eq("organization_id", org).order("name"),
    supabase.from("alerts").select("id, title").eq("organization_id", org).eq("status", "open").order("created_at", { ascending: false }).limit(8),
  ]);

  return (
    <TooltipProvider>
    <ApprovalProvider userId={session.userId}>
    <div className="console flex h-dvh flex-col overflow-hidden">
      <TopBar
        name={session.member.fullName}
        email={session.email}
        orgName={session.organization.name}
        roleLabel={ROLE_LABELS[session.member.role]}
        openAlerts={openAlerts ?? 0}
        admin={isSuperAdmin(session.email)}
        presence={{ organizationId: session.organization.id, memberId: session.member.id }}
        palette={{
          partners: (partners ?? []).map((p) => ({ id: p.id, name: p.name, kind: p.kind })),
          alerts: (alertList ?? []).map((a) => ({ id: a.id, title: a.title })),
        }}
      />
      <div className="flex min-h-0 flex-1">
        <aside className="hidden w-64 shrink-0 flex-col pb-4 pt-2 lg:flex">
          <SidebarNav modules={modules} badges={{ inbox: inboxCount }} />
        </aside>
        <main className="min-w-0 flex-1 overflow-hidden px-2 pb-[calc(4.75rem+env(safe-area-inset-bottom))] lg:pb-3 lg:pl-0 lg:pr-3">
          <div className="relative h-full overflow-y-auto overflow-x-hidden rounded-2xl border bg-card">{children}</div>
        </main>
      </div>
      <MobileTabBar modules={modules} badges={{ inbox: inboxCount }} />
      <AssistantPanel />
    </div>
    </ApprovalProvider>
    </TooltipProvider>
  );
}
