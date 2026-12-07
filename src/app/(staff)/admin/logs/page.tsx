import Link from "next/link";
import { requireStaff } from "@/core/staff/staff";
import { can } from "@/core/staff/permissions";
import { staffDb, fmtDate, pageOf, PAGE_SIZE, isUuid } from "@/core/staff/db";
import { PageTitle, Panel, Table, Td, Pill, Pager, qs, sp, inputCls, labelCls } from "../_ui/ui";
import { StaffForm } from "../_ui/staff-form";
import { liftBan } from "../_actions/tools";

export const metadata = { title: "Journaux" };

type Tab = "securite" | "equipe" | "audit" | "analyses";

export default async function LogsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const staff = await requireStaff("logs.read", "/admin/logs");
  const params = await searchParams;
  const tabs: [Tab, string][] = [
    ["securite", "Sécurité"],
    ...(can(staff.role, "staff_audit.read") ? ([["equipe", "Journal de l'équipe"]] as [Tab, string][]) : []),
    ["audit", "Audit des entreprises"],
    ["analyses", "Analyses"],
  ];
  const tab = (tabs.find(([k]) => k === sp(params.tab))?.[0] ?? "securite") as Tab;
  const page = pageOf(params.p);
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE; // une ligne de plus : y a-t-il une page suivante ?
  const org = isUuid(sp(params.org)) ? sp(params.org) : "";
  const action = sp(params.action).replace(/[^\w.:-]/g, "").slice(0, 60);
  const status = ["pending", "processing", "processed", "failed"].includes(sp(params.status)) ? sp(params.status) : "";
  const db = staffDb();
  const href = (p: number) => qs("/admin/logs", { tab, p, org, action, status });

  let body: React.ReactNode = null;
  let hasNext = false;

  if (tab === "securite") {
    const [events, bans] = await Promise.all([
      db.from("security_events").select("id, at, ip_hash, kind, path").order("at", { ascending: false }).range(from, to),
      page === 1 ? db.from("security_bans").select("ip_hash, until, reason, hits, created_at").gt("until", new Date().toISOString()).order("until", { ascending: false }).limit(100) : Promise.resolve({ data: [] }),
    ]);
    const rows = events.data ?? [];
    hasNext = rows.length > PAGE_SIZE;
    body = (
      <>
        {page === 1 && (
          <Panel title="Réseaux bannis en ce moment" id="bans">
            <Table caption="Bannissements actifs (empreinte de l'IP, jamais l'IP)" head={["Empreinte", "Motif", "Déclenchements", "Jusqu'au", ""]} empty={!bans.data?.length}>
              {((bans.data ?? []) as unknown as { ip_hash: string; until: string; reason: string; hits: number }[]).map((b) => (
                <tr key={b.ip_hash}>
                  <Td mono>{b.ip_hash.slice(0, 16)}…</Td>
                  <Td>{b.reason}</Td>
                  <Td>{b.hits}</Td>
                  <Td>{fmtDate(b.until)}</Td>
                  <Td>{can(staff.role, "security.unban") && (
                    <StaffForm action={liftBan} submit="Lever le bannissement" tone="secondary" confirm="Lever ce bannissement ?">
                      <input type="hidden" name="ip_hash" value={b.ip_hash} />
                    </StaffForm>
                  )}</Td>
                </tr>
              ))}
            </Table>
          </Panel>
        )}
        <Panel title="Événements de sécurité" id="events">
          <Table caption="Événements de sécurité, du plus récent au plus ancien" head={["Date", "Type", "Chemin", "Empreinte"]} empty={!rows.length}>
            {(rows as unknown as { id: number; at: string; ip_hash: string; kind: string; path: string | null }[]).slice(0, PAGE_SIZE).map((e) => (
              <tr key={e.id}><Td className="whitespace-nowrap">{fmtDate(e.at)}</Td><Td><Pill tone={e.kind === "canary_key" ? "red" : "slate"}>{e.kind}</Pill></Td><Td mono>{e.path ?? "—"}</Td><Td mono>{e.ip_hash.slice(0, 12)}…</Td></tr>
            ))}
          </Table>
        </Panel>
      </>
    );
  } else if (tab === "equipe") {
    await requireStaff("staff_audit.read", "/admin/logs?tab=equipe");
    const { data } = await db.from("staff_audit").select("id, at, staff_user_id, action, target_type, target_id, detail").order("at", { ascending: false }).range(from, to);
    const rows = data ?? [];
    hasNext = rows.length > PAGE_SIZE;
    body = (
      <Panel title="Journal de l'équipe (ajout seul)" id="staff">
        <Table caption="Actions et consultations de l'équipe Sentinelle" head={["Date", "Membre", "Action", "Cible", "Détail"]} empty={!rows.length}>
          {(rows as unknown as { id: number; at: string; staff_user_id: string | null; action: string; target_type: string | null; target_id: string | null; detail: unknown }[]).slice(0, PAGE_SIZE).map((r) => (
            <tr key={r.id}>
              <Td className="whitespace-nowrap">{fmtDate(r.at)}</Td>
              <Td mono>{r.staff_user_id?.slice(0, 8) ?? "script"}</Td>
              <Td mono>{r.action}</Td>
              <Td>{r.target_type === "organization" && r.target_id ? <Link className="text-[#1a56cf] hover:underline" href={`/admin/entreprises/${r.target_id}`}>{r.target_type}</Link> : `${r.target_type ?? "—"} ${r.target_id?.slice(0, 12) ?? ""}`}</Td>
              <Td className="max-w-md break-words font-mono text-xs text-slate-600">{JSON.stringify(r.detail).slice(0, 300)}</Td>
            </tr>
          ))}
        </Table>
      </Panel>
    );
  } else if (tab === "audit") {
    let q = db.from("audit_logs").select("id, organization_id, actor_kind, action, entity_type, created_at, organizations(name)").order("created_at", { ascending: false });
    if (org) q = q.eq("organization_id", org);
    if (action) q = q.ilike("action", `${action}%`);
    const { data } = await q.range(from, to);
    const rows = data ?? [];
    hasNext = rows.length > PAGE_SIZE;
    body = (
      <>
        <form role="search" aria-label="Filtrer le journal d'audit" className="mb-4 flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4">
          <input type="hidden" name="tab" value="audit" />
          <div><label htmlFor="org" className={labelCls}>Identifiant d&apos;entreprise</label><input id="org" name="org" defaultValue={org} className={`${inputCls} w-96 font-mono`} /></div>
          <div><label htmlFor="action" className={labelCls}>Action (début)</label><input id="action" name="action" defaultValue={action} placeholder="ex. alert." className={inputCls} /></div>
          <button className="h-10 rounded-md bg-[#1a56cf] px-4 text-sm font-semibold text-white hover:bg-[#1647ad]">Filtrer</button>
        </form>
        <Panel title="Audit des entreprises" id="audit">
          <Table caption="Journal d'audit de toutes les entreprises (sans les métadonnées)" head={["Date", "Entreprise", "Action", "Auteur", "Objet"]} empty={!rows.length}>
            {(rows as unknown as { id: number; organization_id: string; actor_kind: string; action: string; entity_type: string | null; created_at: string; organizations: { name: string } | null }[]).slice(0, PAGE_SIZE).map((r) => (
              <tr key={r.id}>
                <Td className="whitespace-nowrap">{fmtDate(r.created_at)}</Td>
                <Td><Link className="text-[#1a56cf] hover:underline" href={`/admin/entreprises/${r.organization_id}`}>{r.organizations?.name ?? "—"}</Link></Td>
                <Td mono>{r.action}</Td><Td>{r.actor_kind}</Td><Td>{r.entity_type ?? "—"}</Td>
              </tr>
            ))}
          </Table>
        </Panel>
      </>
    );
  } else {
    let q = db.from("events").select("id, organization_id, type, source_module, status, created_at, processed_at, organizations(name)").order("created_at", { ascending: false });
    if (status) q = q.eq("status", status);
    if (org) q = q.eq("organization_id", org);
    const { data } = await q.range(from, to);
    const rows = data ?? [];
    hasNext = rows.length > PAGE_SIZE;
    body = (
      <>
        <nav aria-label="Statut des analyses" className="mb-4 flex flex-wrap gap-2 text-sm">
          {[["", "Toutes"], ["failed", "En échec"], ["pending", "En attente"], ["processing", "En cours"], ["processed", "Terminées"]].map(([k, l]) => (
            <Link key={k} href={qs("/admin/logs", { tab: "analyses", status: k, org })} aria-current={status === k ? "page" : undefined}
              className={`rounded-md px-3 py-1.5 ${status === k ? "bg-[#0d2556] font-semibold text-white" : "bg-white text-[#0d2556] ring-1 ring-slate-200"}`}>{l}</Link>
          ))}
        </nav>
        <Panel title="Événements d'analyse" id="analyses">
          <Table caption="Événements analysés (types, statuts et dates seulement)" head={["Date", "Entreprise", "Type", "Module", "Statut", "Traité le"]} empty={!rows.length}>
            {(rows as unknown as { id: string; organization_id: string; type: string; source_module: string; status: string; created_at: string; processed_at: string | null; organizations: { name: string } | null }[]).slice(0, PAGE_SIZE).map((r) => (
              <tr key={r.id}>
                <Td className="whitespace-nowrap">{fmtDate(r.created_at)}</Td>
                <Td><Link className="text-[#1a56cf] hover:underline" href={`/admin/entreprises/${r.organization_id}`}>{r.organizations?.name ?? "—"}</Link></Td>
                <Td mono>{r.type}</Td><Td>{r.source_module}</Td>
                <Td><Pill tone={r.status === "failed" ? "red" : r.status === "processed" ? "green" : "amber"}>{r.status}</Pill></Td>
                <Td>{fmtDate(r.processed_at)}</Td>
              </tr>
            ))}
          </Table>
        </Panel>
      </>
    );
  }

  return (
    <>
      <PageTitle title="Journaux" description="Journaux du site : sécurité, équipe, audit des entreprises et analyses. 50 lignes par page." />
      <nav aria-label="Journaux" className="mb-4 flex flex-wrap gap-2 text-sm">
        {tabs.map(([k, l]) => (
          <Link key={k} href={qs("/admin/logs", { tab: k })} aria-current={tab === k ? "page" : undefined}
            className={`rounded-md px-3 py-1.5 ${tab === k ? "bg-[#0d2556] font-semibold text-white" : "bg-white text-[#0d2556] ring-1 ring-slate-200 hover:bg-slate-50"}`}>{l}</Link>
        ))}
      </nav>
      {body}
      <Pager page={page} hasNext={hasNext} href={href} />
    </>
  );
}
