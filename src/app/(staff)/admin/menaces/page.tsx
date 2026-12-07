import { requireStaff } from "@/core/staff/staff";
import { can } from "@/core/staff/permissions";
import { staffDb, fmtDate, pageOf, PAGE_SIZE } from "@/core/staff/db";
import { PageTitle, Panel, Table, Td, Pill, Pager, qs, sp, inputCls, labelCls } from "../_ui/ui";
import { StaffForm } from "../_ui/staff-form";
import { createThreat, decideDispute, moderateEntry } from "../_actions/tools";

export const metadata = { title: "Base de menaces" };

const KINDS: Record<string, string> = { email: "Adresse mail", domain: "Domaine", phone: "Téléphone", iban: "IBAN", url: "Lien" };
const STATUS: Record<string, { label: string; tone: "red" | "amber" | "green" }> = {
  blacklisted: { label: "Confirmé", tone: "red" },
  suspect: { label: "Signalé", tone: "amber" },
  greenlisted: { label: "Légitime", tone: "green" },
};
const CATEGORIES: Record<string, string> = { fake_rib: "Faux RIB", ceo_fraud: "Fraude au président", phishing: "Hameçonnage", fake_advisor: "Faux conseiller", investment_scam: "Arnaque à l'investissement", other: "Autre" };
const DISPUTE: Record<string, string> = { pending_email: "Adresse à confirmer", open: "Reçue", in_review: "En examen", accepted: "Acceptée", rejected: "Rejetée" };

/** Modération de la base de menaces : jamais la valeur (elle n'est pas stockée : empreinte seulement), jamais qui a signalé. */
export default async function ThreatsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const staff = await requireStaff("threats.read", "/admin/menaces");
  const params = await searchParams;
  const kind = KINDS[sp(params.kind)] ? sp(params.kind) : "";
  const status = STATUS[sp(params.status)] ? sp(params.status) : "";
  const page = pageOf(params.p);
  const moderate = can(staff.role, "threats.moderate");
  const db = staffDb();

  let q = db.from("reputation_entries").select("id, kind, status, fraud_reports, legit_reports, source, category, label, first_seen, last_seen").order("last_seen", { ascending: false });
  if (kind) q = q.eq("kind", kind);
  if (status) q = q.eq("status", status);
  const [{ data }, disputes] = await Promise.all([
    q.range((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    db.from("reputation_disputes").select("id, entry_id, identifier_kind, reason, status, channel, created_at, email_verified_at").in("status", ["open", "in_review"]).order("created_at").limit(50),
  ]);
  const rows = data ?? [];

  return (
    <>
      <PageTitle title="Base de menaces" description="Entrées (empreintes seulement, jamais la valeur), contestations à décider, retraits et signalements de l'équipe. L'auteur d'un signalement n'est jamais affiché." />

      <Panel title={`Contestations à traiter (${disputes.data?.length ?? 0})`} id="disputes">
        <p className="mb-3 text-xs text-slate-600">Délai légal : un mois. Accepter retire l&apos;entrée de la base ; la contestation est gardée.</p>
        <Table caption="Contestations reçues ou en examen" head={["Reçue le", "Type", "Motif", "Statut", ...(moderate ? ["Décision"] : [])]} empty={!disputes.data?.length}>
          {(disputes.data ?? []).map((d: { id: string; entry_id: string | null; identifier_kind: string | null; reason: string; status: string; created_at: string }) => (
            <tr key={d.id}>
              <Td className="whitespace-nowrap">{fmtDate(d.created_at)}</Td>
              <Td>{KINDS[d.identifier_kind ?? ""] ?? "—"}</Td>
              <Td className="max-w-md whitespace-pre-line">{d.reason.slice(0, 600)}</Td>
              <Td><Pill tone="amber">{DISPUTE[d.status] ?? d.status}</Pill></Td>
              {moderate && (
                <Td>
                  <StaffForm action={decideDispute} submit="Décider" className="w-72">
                    <input type="hidden" name="id" value={d.id} />
                    <label htmlFor={`dec-${d.id}`} className="sr-only">Décision</label>
                    <select id={`dec-${d.id}`} name="decision" className={`${inputCls} w-full`} defaultValue="in_review">
                      <option value="in_review">Passer en examen</option>
                      <option value="accepted">Accepter (retirer l&apos;entrée)</option>
                      <option value="rejected">Rejeter</option>
                    </select>
                    <label htmlFor={`note-${d.id}`} className="sr-only">Motivation</label>
                    <input id={`note-${d.id}`} name="note" placeholder="Motivation (obligatoire pour décider)" className={`${inputCls} mt-2 w-full`} />
                  </StaffForm>
                </Td>
              )}
            </tr>
          ))}
        </Table>
      </Panel>

      <form role="search" aria-label="Filtrer les entrées" className="mb-4 flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div>
          <label htmlFor="kind" className={labelCls}>Type</label>
          <select id="kind" name="kind" defaultValue={kind} className={inputCls}><option value="">Tous</option>{Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        </div>
        <div>
          <label htmlFor="status" className={labelCls}>Statut</label>
          <select id="status" name="status" defaultValue={status} className={inputCls}><option value="">Tous</option>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select>
        </div>
        <button className="h-10 rounded-md bg-[#1a56cf] px-4 text-sm font-semibold text-white hover:bg-[#1647ad]">Filtrer</button>
      </form>

      <Panel title="Entrées" id="entries">
        <Table caption="Entrées de la base de menaces" head={["Type", "Statut", "Fraude", "Légitime", "Catégorie", "Source", "Vu de", "à", ...(moderate ? ["Actions"] : [])]} empty={!rows.length}>
          {rows.slice(0, PAGE_SIZE).map((e: { id: string; kind: string; status: string; fraud_reports: number; legit_reports: number; source: string; category: string | null; label: string | null; first_seen: string; last_seen: string }) => (
            <tr key={e.id}>
              <Td>{KINDS[e.kind] ?? e.kind}</Td>
              <Td><Pill tone={STATUS[e.status]?.tone ?? "amber"}>{STATUS[e.status]?.label ?? e.status}</Pill></Td>
              <Td>{e.fraud_reports}</Td>
              <Td>{e.legit_reports}</Td>
              <Td>{CATEGORIES[e.category ?? ""] ?? "—"}</Td>
              <Td>{e.source}</Td>
              <Td className="whitespace-nowrap">{fmtDate(e.first_seen)}</Td>
              <Td className="whitespace-nowrap">{fmtDate(e.last_seen)}</Td>
              {moderate && (
                <Td>
                  <details>
                    <summary className="cursor-pointer text-sm font-semibold text-[#1a56cf]">Modérer</summary>
                    <StaffForm action={moderateEntry} submit="Appliquer" tone="danger" className="mt-2 w-64" confirm="Appliquer cette mesure à l'entrée ?">
                      <input type="hidden" name="id" value={e.id} />
                      <label htmlFor={`op-${e.id}`} className="sr-only">Mesure</label>
                      <select id={`op-${e.id}`} name="op" className={`${inputCls} w-full`}>
                        <option value="suspend">Ramener à « signalé »</option>
                        <option value="takedown">Retirer de la base</option>
                      </select>
                      <label htmlFor={`why-${e.id}`} className="sr-only">Motif</label>
                      <input id={`why-${e.id}`} name="reason" required minLength={5} placeholder="Motif" className={`${inputCls} mt-2 w-full`} />
                    </StaffForm>
                  </details>
                </Td>
              )}
            </tr>
          ))}
        </Table>
        <Pager page={page} hasNext={rows.length > PAGE_SIZE} href={(p) => qs("/admin/menaces", { kind, status, p })} />
      </Panel>

      {moderate && (
        <Panel title="Signalement base de données (équipe)" id="create">
          <p className="mb-2 text-xs text-slate-600">La valeur saisie est transformée en empreinte puis oubliée : elle n&apos;est ni stockée ni journalisée. L&apos;entrée part au statut « signalé ».</p>
          <StaffForm action={createThreat} submit="Ajouter à la base">
            <div className="flex flex-wrap gap-3">
              <div><label htmlFor="t-kind" className={labelCls}>Type</label><select id="t-kind" name="kind" className={inputCls}>{Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
              <div><label htmlFor="t-value" className={labelCls}>Valeur</label><input id="t-value" name="value" required autoComplete="off" className={`${inputCls} w-72`} /></div>
              <div><label htmlFor="t-cat" className={labelCls}>Catégorie</label><select id="t-cat" name="category" className={inputCls}>{Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
              <div><label htmlFor="t-label" className={labelCls}>Libellé public (facultatif)</label><input id="t-label" name="label" maxLength={200} className={`${inputCls} w-64`} /></div>
            </div>
          </StaffForm>
        </Panel>
      )}
    </>
  );
}
