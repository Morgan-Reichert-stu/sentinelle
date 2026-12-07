import Link from "next/link";
import { requireStaff } from "@/core/staff/staff";
import { can } from "@/core/staff/permissions";
import { staffDb, fmtDate, nowMs } from "@/core/staff/db";
import { ruleLabel } from "@/core/moderation/bots";
import { LEVELS } from "@/core/network/levels";
import { PageTitle, Panel, Stat, Severity, Table, Td, Pill } from "./_ui/ui";

export const metadata = { title: "Vue d'ensemble" };

const BUG_STATUS: Record<string, string> = { new: "Nouveau", triaged: "Trié", fixed: "Corrigé", wontfix: "Sans suite" };

export default async function AdminHome() {
  const staff = await requireStaff("overview.read", "/admin");
  const db = staffDb();
  const since = new Date(nowMs() - 86_400_000).toISOString();
  const now = new Date().toISOString();
  const head = { count: "exact" as const, head: true };

  const [levels, partnersPending, flagsHigh, flagsMedium, flagsLow, bugsNew, secEvents, bans, flags, bugs, pending] = await Promise.all([
    db.rpc("staff_levels"),
    db.from("organizations").select("id", head).neq("kind", "company").neq("partner_status", "approved"),
    db.from("moderation_flags").select("id", head).eq("status", "open").eq("severity", "high"),
    db.from("moderation_flags").select("id", head).eq("status", "open").eq("severity", "medium"),
    db.from("moderation_flags").select("id", head).eq("status", "open").eq("severity", "low"),
    db.from("bug_reports").select("id", head).eq("status", "new"),
    db.from("security_events").select("id", head).gt("at", since),
    db.from("security_bans").select("ip_hash", head).gt("until", now),
    db.from("moderation_flags").select("id, rule, severity, title, created_at, organization_id, organizations(name)").eq("status", "open").order("created_at", { ascending: false }).limit(8),
    db.from("bug_reports").select("id, created_at, route, status, error").order("created_at", { ascending: false }).limit(8),
    db.from("staff_pending_actions").select("id", head).eq("status", "pending").gt("expires_at", now),
  ]);
  const byLevel = new Map<number, number>(((levels.data ?? []) as unknown as { certification_level: number; n: number }[]).map((r) => [r.certification_level, Number(r.n)]));
  const totalOrgs = [...byLevel.values()].reduce((a, b) => a + b, 0);

  return (
    <>
      <PageTitle title="Vue d'ensemble" description="État du réseau, signalements à examiner et santé de la plateforme. Chiffres en direct, sans donnée personnelle." />

      <section aria-labelledby="orgs-title" className="mb-6">
        <h2 id="orgs-title" className="mb-2 font-heading text-lg font-semibold text-[#0d2556]">Entreprises par niveau ({totalOrgs})</h2>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {LEVELS.map((l) => (
            <Stat key={l.level} label={l.short} value={byLevel.get(l.level) ?? 0} hint={l.name} />
          ))}
          <Stat label="Partenaires à agréer" value={partnersPending.count ?? 0} tone={(partnersPending.count ?? 0) > 0 ? "amber" : "slate"} />
        </dl>
      </section>

      <section aria-labelledby="watch-title" className="mb-6">
        <h2 id="watch-title" className="mb-2 font-heading text-lg font-semibold text-[#0d2556]">À surveiller</h2>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <Stat label="Signalements graves" value={flagsHigh.count ?? 0} tone={(flagsHigh.count ?? 0) > 0 ? "red" : "slate"} />
          <Stat label="Signalements moyens" value={flagsMedium.count ?? 0} tone={(flagsMedium.count ?? 0) > 0 ? "amber" : "slate"} />
          <Stat label="Signalements faibles" value={flagsLow.count ?? 0} />
          <Stat label="Bugs nouveaux" value={bugsNew.count ?? 0} tone={(bugsNew.count ?? 0) > 0 ? "blue" : "slate"} />
          <Stat label="Événements de sécurité" value={secEvents.count ?? 0} hint="24 dernières heures" />
          <Stat label="Réseaux bannis" value={bans.count ?? 0} hint="en ce moment" />
        </dl>
        {can(staff.role, "pending.approve") && (pending.count ?? 0) > 0 && (
          <p className="mt-3 text-sm">
            <Link href="/admin/validations" className="font-semibold text-[#1a56cf] underline underline-offset-4">
              {pending.count} action(s) attendent une seconde validation
            </Link>
          </p>
        )}
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Derniers signalements ouverts" id="flags" actions={can(staff.role, "moderation.read") ? <Link href="/admin/moderation" className="text-sm font-semibold text-[#1a56cf] hover:underline">File de modération</Link> : null}>
          <Table caption="Derniers signalements de modération ouverts" head={["Gravité", "Signalement", "Entreprise", "Date"]} empty={!flags.data?.length}>
            {((flags.data ?? []) as unknown as { id: string; rule: string; severity: string; title: string; created_at: string; organization_id: string | null; organizations: { name: string } | null }[]).map((f) => (
              <tr key={f.id}>
                <Td><Severity value={f.severity} /></Td>
                <Td><span className="font-medium">{f.title}</span><br /><span className="text-xs text-slate-500">{ruleLabel(f.rule)}</span></Td>
                <Td>{f.organization_id ? <Link className="text-[#1a56cf] hover:underline" href={`/admin/entreprises/${f.organization_id}`}>{f.organizations?.name ?? "—"}</Link> : <Pill>Global</Pill>}</Td>
                <Td className="whitespace-nowrap text-slate-600">{fmtDate(f.created_at)}</Td>
              </tr>
            ))}
          </Table>
        </Panel>

        <Panel title="Derniers bugs signalés" id="bugs" actions={<Link href="/admin/bugs" className="text-sm font-semibold text-[#1a56cf] hover:underline">Tous les bugs</Link>}>
          <Table caption="Derniers signalements de bugs" head={["Date", "Page", "Erreur", "Statut"]} empty={!bugs.data?.length}>
            {((bugs.data ?? []) as unknown as { id: string; created_at: string; route: string | null; status: string; error: { message?: string; digest?: string } | null }[]).map((b) => (
              <tr key={b.id}>
                <Td className="whitespace-nowrap text-slate-600">{fmtDate(b.created_at)}</Td>
                <Td mono><Link className="text-[#1a56cf] hover:underline" href={`/admin/bugs?id=${b.id}`}>{b.route ?? "—"}</Link></Td>
                <Td className="max-w-xs truncate">{b.error?.message ?? b.error?.digest ?? "—"}</Td>
                <Td><Pill tone={b.status === "new" ? "blue" : "slate"}>{BUG_STATUS[b.status] ?? b.status}</Pill></Td>
              </tr>
            ))}
          </Table>
        </Panel>
      </div>
    </>
  );
}
