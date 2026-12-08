import { getSession } from "@/core/auth/session";
import { can, ROLE_LABELS } from "@/core/auth/permissions";
import { MODULES } from "@/core/modules/registry";
import { getInbox } from "@/core/inbox";
import { createClient } from "@/lib/supabase/server";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { MobileTabBar } from "@/components/layout/mobile-tab-bar";
import { TopBar } from "@/components/layout/top-bar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ApprovalProvider } from "@/components/approval/approval-provider";
import { Assistant } from "@/components/assistant/assistant";
import { AnnouncementBanner } from "@/components/support/announcement-banner";
import { SurveyPrompt } from "@/components/community/survey-prompt";
import { BreadcrumbRecorder } from "@/components/support/breadcrumbs";
import { BugReportButton } from "@/components/support/bug-report-button";
import type { Sanction } from "@/core/staff/sanctions";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  const supabase = await createClient();
  const modules = MODULES.filter((m) => (!m.permission || can(session.member.role, m.permission)) && (!m.kinds || m.kinds.includes(session.organization.kind)));
  const org = session.organization.id;

  const { mine: inboxCount } = await getInbox(session);
  const [{ data: partners }, { data: alertList }] = await Promise.all([
    supabase.from("counterparties").select("id, name, kind").eq("organization_id", org).order("name"),
    supabase.from("alerts").select("id, title").eq("organization_id", org).eq("status", "open").order("created_at", { ascending: false }).limit(8),
  ]);

  return (
    <TooltipProvider>
    <ApprovalProvider userId={session.userId}>
    <div className="flex h-dvh flex-col overflow-hidden">
      <BreadcrumbRecorder />
      <Assistant firstName={session.member.fullName.split(" ")[0]} />
      <TopBar
        name={session.member.fullName}
        email={session.email}
        orgName={session.organization.name}
        roleLabel={ROLE_LABELS[session.member.role]}
        palette={{
          partners: (partners ?? []).map((p) => ({ id: p.id, name: p.name, kind: p.kind })),
          alerts: (alertList ?? []).map((a) => ({ id: a.id, title: a.title })),
        }}
      />
      {session.sanction && <SanctionBanner sanction={session.sanction} />}
      <AnnouncementBanner audience="console" orgId={org} />
      {session.organization.kind !== "company" && <AnnouncementBanner audience="partners" orgId={org} />}
      <SurveyPrompt session={session} />
      <div className="flex min-h-0 flex-1">
        <aside className="hidden w-64 shrink-0 flex-col pb-4 pt-2 lg:flex">
          <SidebarNav modules={modules} badges={{ inbox: inboxCount }} />
          <BugReportButton className="mx-3 mt-2" />
        </aside>
        <main className="min-w-0 flex-1 overflow-hidden px-2 pb-[calc(4.75rem+env(safe-area-inset-bottom))] lg:pb-3 lg:pl-0 lg:pr-3">
          <div className="relative h-full overflow-y-auto overflow-x-hidden rounded-xl border bg-card">{children}</div>
        </main>
      </div>
      <MobileTabBar modules={modules} badges={{ inbox: inboxCount }} />
    </div>
    </ApprovalProvider>
    </TooltipProvider>
  );
}

/**
 * Mesure de l'équipe Sentinelle en cours (avertissement, réseau restreint, suspension) : toujours visible,
 * avec le motif, pour que la personne comprenne pourquoi une action est refusée.
 */
const SANCTION_TEXT: Record<Exclude<Sanction["kind"], "banned">, string> = {
  warning: "Avertissement de l'équipe Sentinelle",
  network_restricted: "Échanges avec le réseau suspendus : plus de demandes de confirmation ni de signalements",
  suspended: "Espace suspendu : consultable, mais aucune modification n'est possible",
};

function SanctionBanner({ sanction }: { sanction: Sanction }) {
  if (sanction.kind === "banned") return null;
  const until = sanction.expires_at ? ` (jusqu'au ${new Date(sanction.expires_at).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" })})` : "";
  return (
    <div className="px-2 pt-2">
      <div role="status" className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm text-amber-950">
        <p className="font-semibold">{SANCTION_TEXT[sanction.kind]}{until}</p>
        <p className="mt-0.5 whitespace-pre-line">Motif : {sanction.reason}</p>
        <p className="mt-0.5">Pour toute question ou contestation, contactez l&apos;équipe Sentinelle (le détail est dans « À traiter »).</p>
      </div>
    </div>
  );
}
