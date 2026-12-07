import Link from "next/link";
import { requireStaff } from "@/core/staff/staff";
import { can } from "@/core/staff/permissions";
import { staffDb, fmtDate, pageOf, PAGE_SIZE, isUuid } from "@/core/staff/db";
import { PageTitle, Panel, Table, Td, Pill, Pager, qs, sp, inputCls, labelCls } from "../_ui/ui";
import { StaffForm } from "../_ui/staff-form";
import { updateBug } from "../_actions/tools";

export const metadata = { title: "Signalements de bugs" };

const STATUS: Record<string, { label: string; tone: "blue" | "amber" | "green" | "slate" }> = {
  new: { label: "Nouveau", tone: "blue" },
  triaged: { label: "Trié", tone: "amber" },
  fixed: { label: "Corrigé", tone: "green" },
  wontfix: { label: "Sans suite", tone: "slate" },
};
const CRUMB: Record<string, string> = { route: "Page", click: "Clic", submit: "Envoi", error: "Erreur", fetch: "Requête" };

type Bug = {
  id: string; created_at: string; route: string | null; message: string | null; status: string; staff_note: string | null; organization_id: string | null;
  error: { message?: string | null; digest?: string | null; stack?: string | null } | null;
  breadcrumbs: { t: number; type: string; msg: string }[];
  context: { viewport?: string | null; ua?: string | null; lang?: string | null; release?: string | null };
};

const secs = (ms: number) => `${(ms / 1000).toFixed(1).replace(".", ",")} s`;

export default async function BugsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const staff = await requireStaff("bugs.read", "/admin/bugs");
  const params = await searchParams;
  const page = pageOf(params.p);
  const status = STATUS[sp(params.status)] ? sp(params.status) : "";
  const id = isUuid(sp(params.id)) ? sp(params.id) : "";
  const db = staffDb();

  let q = db.from("bug_reports").select("id, created_at, route, status, error, organization_id").order("created_at", { ascending: false });
  if (status) q = q.eq("status", status);
  const { data } = await q.range((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const list = (data ?? []) as Bug[];
  const bug = id ? ((await db.from("bug_reports").select("*").eq("id", id).maybeSingle()).data as Bug | null) : null;
  const t0 = bug?.breadcrumbs?.[0]?.t ?? 0;

  return (
    <>
      <PageTitle title="Signalements de bugs" description="Envoyés en un clic depuis la console. Aucun identifiant de personne ni adresse ; l'entreprise n'apparaît que si la personne a accepté d'être recontactée." />

      <nav aria-label="Statut" className="mb-4 flex flex-wrap gap-2 text-sm">
        {[["", "Tous"], ...Object.entries(STATUS).map(([k, v]) => [k, v.label])].map(([k, l]) => (
          <Link key={k} href={qs("/admin/bugs", { status: k })} aria-current={status === k ? "page" : undefined}
            className={`rounded-md px-3 py-1.5 ${status === k ? "bg-[#0d2556] font-semibold text-white" : "bg-white text-[#0d2556] ring-1 ring-slate-200"}`}>{l}</Link>
        ))}
      </nav>

      {bug && (
        <Panel title={`Signalement du ${fmtDate(bug.created_at)}`} id="detail" actions={<Link className="text-sm text-[#1a56cf] hover:underline" href={qs("/admin/bugs", { status, p: page })}>Fermer</Link>}>
          <dl className="grid grid-cols-[9rem_1fr] gap-x-4 gap-y-2 text-sm">
            <dt className="text-slate-500">Page</dt><dd className="font-mono">{bug.route ?? "—"}</dd>
            <dt className="text-slate-500">Message</dt><dd className="whitespace-pre-line">{bug.message || "—"}</dd>
            <dt className="text-slate-500">Erreur</dt>
            <dd>{bug.error ? <><span>{bug.error.message ?? "—"}</span>{bug.error.digest && <span className="ml-2 font-mono text-xs">réf. {bug.error.digest}</span>}{bug.error.stack && <p className="font-mono text-xs text-slate-600">{bug.error.stack}</p>}</> : "—"}</dd>
            <dt className="text-slate-500">Contexte</dt>
            <dd className="text-xs">Écran {bug.context?.viewport ?? "?"} · langue {bug.context?.lang ?? "?"} · version {bug.context?.release ?? "?"}<br /><span className="text-slate-600">{bug.context?.ua ?? ""}</span></dd>
            <dt className="text-slate-500">Recontact</dt>
            <dd>{bug.organization_id ? (can(staff.role, "orgs.read") ? <Link className="text-[#1a56cf] hover:underline" href={`/admin/entreprises/${bug.organization_id}`}>Entreprise jointe</Link> : "Entreprise jointe") : "Non demandé"}</dd>
          </dl>

          <h3 className="mt-5 text-sm font-semibold text-[#0d2556]">Fil des dernières actions (anonymisé)</h3>
          {bug.breadcrumbs?.length ? (
            <ol className="mt-2 border-l-2 border-slate-200 pl-4 text-sm">
              {bug.breadcrumbs.map((c, i) => (
                <li key={i} className="relative mb-1.5">
                  <span aria-hidden="true" className={`absolute -left-[1.4rem] top-1.5 size-2.5 rounded-full ${c.type === "error" ? "bg-red-600" : c.type === "fetch" ? "bg-amber-500" : "bg-[#1a56cf]"}`} />
                  <span className="inline-block w-16 font-mono text-xs text-slate-500">+{secs(c.t - t0)}</span>
                  <span className="mr-2 inline-block w-16 text-xs font-semibold uppercase text-slate-600">{CRUMB[c.type] ?? c.type}</span>
                  <span className={c.type === "error" ? "text-red-800" : ""}>{c.msg}</span>
                </li>
              ))}
            </ol>
          ) : <p className="text-sm text-slate-500">Aucune action enregistrée.</p>}

          {can(staff.role, "bugs.triage") && (
            <StaffForm action={updateBug} submit="Enregistrer" className="mt-5 border-t border-slate-200 pt-4">
              <input type="hidden" name="id" value={bug.id} />
              <div className="flex flex-wrap gap-3">
                <div>
                  <label htmlFor="status" className={labelCls}>Statut</label>
                  <select id="status" name="status" defaultValue={bug.status} className={inputCls}>
                    {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                  </select>
                </div>
              </div>
              <label htmlFor="staff_note" className={`${labelCls} mt-3`}>Note de l&apos;équipe</label>
              <textarea id="staff_note" name="staff_note" rows={3} maxLength={2000} defaultValue={bug.staff_note ?? ""} className={`${inputCls} h-auto w-full py-2`} />
            </StaffForm>
          )}
        </Panel>
      )}

      <Panel title="Signalements" id="list">
        <Table caption="Signalements de bugs, du plus récent au plus ancien" head={["Date", "Page", "Erreur", "Recontact", "Statut"]} empty={!list.length}>
          {list.slice(0, PAGE_SIZE).map((b) => (
            <tr key={b.id} className={b.id === id ? "bg-[#eef3fd]" : ""}>
              <Td className="whitespace-nowrap"><Link className="text-[#1a56cf] hover:underline" href={qs("/admin/bugs", { status, p: page, id: b.id })}>{fmtDate(b.created_at)}</Link></Td>
              <Td mono>{b.route ?? "—"}</Td>
              <Td className="max-w-sm truncate">{b.error?.message ?? b.error?.digest ?? "—"}</Td>
              <Td>{b.organization_id ? "oui" : "—"}</Td>
              <Td><Pill tone={STATUS[b.status]?.tone ?? "slate"}>{STATUS[b.status]?.label ?? b.status}</Pill></Td>
            </tr>
          ))}
        </Table>
        <Pager page={page} hasNext={list.length > PAGE_SIZE} href={(p) => qs("/admin/bugs", { status, p })} />
      </Panel>
    </>
  );
}
