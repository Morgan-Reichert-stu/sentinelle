import Link from "next/link";
import { requireStaff } from "@/core/staff/staff";
import { staffDb, fmtDate, pageOf, PAGE_SIZE } from "@/core/staff/db";
import { PageTitle, Panel, Table, Td, Pill, Pager, qs, sp, labelCls, inputCls } from "../_ui/ui";

export const metadata = { title: "Alertes" };

const LEVEL: Record<string, { label: string; tone: "red" | "amber" | "slate" | "blue" }> = {
  critical: { label: "Critique", tone: "red" },
  high: { label: "Élevé", tone: "red" },
  medium: { label: "Moyen", tone: "amber" },
  low: { label: "Faible", tone: "slate" },
};
const STATUS: Record<string, string> = { open: "Ouverte", fraud: "Fraude confirmée", legit: "Légitime", dismissed: "Écartée" };

/** Vue transverse des alertes : métadonnées seulement (niveau, statut, catégorie, type d'objet, dates). Jamais le contenu. */
export default async function AlertsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireStaff("alerts.read", "/admin/alertes");
  const params = await searchParams;
  const level = sp(params.level).replace(/\W/g, "").slice(0, 20);
  const status = STATUS[sp(params.status)] ? sp(params.status) : "";
  const page = pageOf(params.p);
  const db = staffDb();
  let q = db.from("alerts").select("id, organization_id, level, status, category, entity_type, created_at, resolved_at, organizations(name)").order("created_at", { ascending: false });
  if (level) q = q.eq("level", level);
  if (status) q = q.eq("status", status);
  const [{ data }, stats] = await Promise.all([q.range((page - 1) * PAGE_SIZE, page * PAGE_SIZE), db.rpc("staff_alert_stats")]);
  const rows = data ?? [];
  const statRows = (stats.data ?? []) as { level: string; status: string; n: number }[];
  const levels = [...new Set(statRows.map((s) => s.level))];

  return (
    <>
      <PageTitle title="Alertes" description="Toutes les entreprises, par gravité et statut. Métadonnées seulement : aucun contenu de mail, aucun IBAN, aucun montant." />
      <Panel title="Compteurs" id="stats">
        <Table caption="Nombre d'alertes par gravité et par statut" head={["Gravité", ...Object.values(STATUS)]} empty={!levels.length}>
          {levels.map((l) => (
            <tr key={l}>
              <Td><Pill tone={LEVEL[l]?.tone ?? "slate"}>{LEVEL[l]?.label ?? l}</Pill></Td>
              {Object.keys(STATUS).map((s) => <Td key={s}>{statRows.find((r) => r.level === l && r.status === s)?.n ?? 0}</Td>)}
            </tr>
          ))}
        </Table>
      </Panel>

      <form role="search" aria-label="Filtrer les alertes" className="mb-4 flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div>
          <label htmlFor="level" className={labelCls}>Gravité</label>
          <select id="level" name="level" defaultValue={level} className={inputCls}>
            <option value="">Toutes</option>
            {levels.map((l) => <option key={l} value={l}>{LEVEL[l]?.label ?? l}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="status" className={labelCls}>Statut</label>
          <select id="status" name="status" defaultValue={status} className={inputCls}>
            <option value="">Tous</option>
            {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <button className="h-10 rounded-md bg-[#1a56cf] px-4 text-sm font-semibold text-white hover:bg-[#1647ad]">Filtrer</button>
      </form>

      <Panel title="Alertes" id="list">
        <Table caption="Alertes de toutes les entreprises" head={["Date", "Entreprise", "Gravité", "Catégorie", "Objet", "Statut", "Close le"]} empty={!rows.length}>
          {(rows as unknown as { id: string; organization_id: string; level: string; status: string; category: string | null; entity_type: string; created_at: string; resolved_at: string | null; organizations: { name: string } | null }[]).slice(0, PAGE_SIZE).map((a) => (
            <tr key={a.id}>
              <Td className="whitespace-nowrap">{fmtDate(a.created_at)}</Td>
              <Td><Link className="text-[#1a56cf] hover:underline" href={`/admin/entreprises/${a.organization_id}`}>{a.organizations?.name ?? "—"}</Link></Td>
              <Td><Pill tone={LEVEL[a.level]?.tone ?? "slate"}>{LEVEL[a.level]?.label ?? a.level}</Pill></Td>
              <Td>{a.category ?? "—"}</Td>
              <Td>{a.entity_type}</Td>
              <Td>{STATUS[a.status] ?? a.status}</Td>
              <Td>{fmtDate(a.resolved_at)}</Td>
            </tr>
          ))}
        </Table>
        <Pager page={page} hasNext={rows.length > PAGE_SIZE} href={(p) => qs("/admin/alertes", { level, status, p })} />
      </Panel>
    </>
  );
}
