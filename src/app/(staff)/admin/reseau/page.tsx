import Link from "next/link";
import { requireStaff } from "@/core/staff/staff";
import { staffDb, pageOf, fmtDate, PAGE_SIZE } from "@/core/staff/db";
import { SANCTION_LABELS, type SanctionKind } from "@/core/staff/permissions";
import { LEVELS } from "@/core/network/levels";
import { PageTitle, Panel, Table, Td, Pill, Pager, qs, sp, inputCls, labelCls, KIND_LABELS, SANCTION_TONE } from "../_ui/ui";

export const metadata = { title: "Réseau" };

type Row = {
  id: string; name: string; siren: string | null; kind: string; certification_level: number; partner_status: string; created_at: string;
  members: number; sponsor_id: string | null; sponsor_name: string | null; sanction: SanctionKind | null; relationships: number; total: number;
};

export default async function NetworkPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireStaff("orgs.read", "/admin/reseau");
  const params = await searchParams;
  const q = sp(params.q).slice(0, 100);
  const level = sp(params.level);
  const kind = sp(params.kind);
  const sanctioned = sp(params.sanctioned);
  const page = pageOf(params.p);
  const db = staffDb();

  const [{ data, error }, partners, rels] = await Promise.all([
    db.rpc("staff_org_overview", {
      p_search: q || null,
      p_level: /^[0-4]$/.test(level) ? Number(level) : null,
      p_kind: ["company", "accountant", "insurer", "bank"].includes(kind) ? kind : null,
      p_sanctioned: sanctioned === "yes" ? true : sanctioned === "no" ? false : null,
      p_limit: PAGE_SIZE,
      p_offset: (page - 1) * PAGE_SIZE,
    }),
    db.rpc("staff_partner_clients"),
    db.from("org_relationships").select("id", { count: "exact", head: true }).eq("status", "active"),
  ]);
  const rows = (data ?? []) as Row[];
  const total = rows[0]?.total ?? 0;
  const href = (p: number) => qs("/admin/reseau", { q, level, kind, sanctioned, p });

  return (
    <>
      <PageTitle title="Réseau" description="Toutes les entreprises du réseau Sentinelle : niveau, parrain, membres, sanctions. Cliquez sur un nom pour ouvrir le dossier (consultation journalisée)." />

      <form role="search" aria-label="Filtrer les entreprises" className="mb-4 flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div>
          <label htmlFor="q" className={labelCls}>Nom, SIREN ou domaine</label>
          <input id="q" name="q" defaultValue={q} className={`${inputCls} w-64`} />
        </div>
        <div>
          <label htmlFor="level" className={labelCls}>Niveau</label>
          <select id="level" name="level" defaultValue={level} className={inputCls}>
            <option value="">Tous</option>
            {LEVELS.map((l) => <option key={l.level} value={l.level}>{l.short}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="kind" className={labelCls}>Type</label>
          <select id="kind" name="kind" defaultValue={kind} className={inputCls}>
            <option value="">Tous</option>
            {Object.entries(KIND_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="sanctioned" className={labelCls}>Sanction</label>
          <select id="sanctioned" name="sanctioned" defaultValue={sanctioned} className={inputCls}>
            <option value="">Toutes</option>
            <option value="yes">Sanctionnées</option>
            <option value="no">Sans sanction</option>
          </select>
        </div>
        <button className="h-10 rounded-md bg-[#1a56cf] px-4 text-sm font-semibold text-white hover:bg-[#1647ad] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#1a56cf]">Filtrer</button>
      </form>

      <Panel title={`Entreprises (${total})`} id="orgs">
        {error && <p role="alert" className="text-sm text-red-700">Lecture impossible : {error.message}</p>}
        <Table caption="Entreprises du réseau" head={["Entreprise", "SIREN", "Type", "Niveau", "Parrain", "Membres", "Liens", "Sanction", "Inscrite le"]} empty={!rows.length}>
          {rows.map((o) => (
            <tr key={o.id}>
              <Td><Link href={`/admin/entreprises/${o.id}`} className="font-medium text-[#1a56cf] hover:underline">{o.name}</Link></Td>
              <Td mono>{o.siren ?? "—"}</Td>
              <Td>{KIND_LABELS[o.kind] ?? o.kind}{o.kind !== "company" && o.partner_status !== "approved" && <> <Pill tone="amber">à agréer</Pill></>}</Td>
              <Td><Pill tone={o.certification_level >= 3 ? "green" : o.certification_level >= 1 ? "blue" : "slate"}>{LEVELS[o.certification_level]?.short ?? o.certification_level}</Pill></Td>
              <Td>{o.sponsor_id ? <Link href={`/admin/entreprises/${o.sponsor_id}`} className="text-[#1a56cf] hover:underline">{o.sponsor_name}</Link> : "—"}</Td>
              <Td>{o.members}</Td>
              <Td>{o.relationships}</Td>
              <Td>{o.sanction ? <Pill tone={SANCTION_TONE[o.sanction]}>{SANCTION_LABELS[o.sanction]}</Pill> : "—"}</Td>
              <Td className="whitespace-nowrap text-slate-600">{fmtDate(o.created_at)}</Td>
            </tr>
          ))}
        </Table>
        <Pager page={page} hasNext={page * PAGE_SIZE < total} href={href} />
      </Panel>

      <Panel title="Relations" id="relations">
        <p className="mb-3 text-sm text-slate-600">
          {rels.count ?? 0} relation(s) client ⇄ fournisseur actives entre entreprises certifiées. Partenaires et nombre de clients équipés :
        </p>
        <Table caption="Partenaires et nombre de clients" head={["Partenaire", "Type", "Clients actifs", "En attente"]} empty={!partners.data?.length}>
          {(partners.data ?? []).map((p: { partner_org_id: string; partner_name: string; kind: string; active: number; pending: number }) => (
            <tr key={p.partner_org_id}>
              <Td><Link href={`/admin/entreprises/${p.partner_org_id}`} className="font-medium text-[#1a56cf] hover:underline">{p.partner_name}</Link></Td>
              <Td>{KIND_LABELS[p.kind] ?? p.kind}</Td>
              <Td>
                <span className="inline-flex items-center gap-2">
                  <span aria-hidden="true" className="inline-block h-2 rounded bg-[#1a56cf]" style={{ width: `${Math.min(160, 8 + Number(p.active) * 8)}px` }} />
                  {p.active}
                </span>
              </Td>
              <Td>{p.pending}</Td>
            </tr>
          ))}
        </Table>
      </Panel>
    </>
  );
}
