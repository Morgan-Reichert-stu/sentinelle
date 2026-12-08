import Link from "next/link";
import { requireStaff, hasFreshStepUp } from "@/core/staff/staff";
import { staffDb, fmtDate, maskEmail, nowMs, pageOf, PAGE_SIZE } from "@/core/staff/db";
import {
  ERASURE_EFFECTS, isLate, isOpen, privacyStats, PRIVACY_KIND_LABELS, PRIVACY_KINDS, PRIVACY_STATUS_LABELS, PRIVACY_STATUSES,
  type PrivacyRequest,
} from "@/core/staff/compliance";
import { PageTitle, Panel, StatStrip, Table, Td, Pill, Pager, Tabs, qs, sp, inputCls, labelCls, type PillTone } from "../_ui/ui";
import { StaffForm } from "../_ui/staff-form";
import { confirmIdentity, createPrivacyRequest, erasePrivacySubject, updatePrivacyRequest } from "../_actions/ops";

export const metadata = { title: "Demandes RGPD" };

const STATUS_TONE: Record<string, PillTone> = { received: "blue", in_progress: "amber", done: "green", rejected: "slate" };
const BASE = "/admin/rgpd";

function daysLeft(due: string, now: number) {
  return Math.ceil((new Date(due).getTime() - now) / 86_400_000);
}

export default async function PrivacyPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const staff = await requireStaff("privacy.requests", BASE);
  const params = await searchParams;
  const view = (["ouvertes", "closes", "toutes"] as const).find((v) => v === sp(params.vue)) ?? "ouvertes";
  const page = pageOf(params.p);
  const from = (page - 1) * PAGE_SIZE;
  const db = staffDb();

  let q = db.from("privacy_requests").select("id, kind, requester_email, organization_id, user_id, received_at, due_at, status, handled_by, note, closed_at");
  if (view === "ouvertes") q = q.in("status", ["received", "in_progress"]).order("due_at");
  else if (view === "closes") q = q.in("status", ["done", "rejected"]).order("closed_at", { ascending: false });
  else q = q.order("received_at", { ascending: false });
  const [{ data, error }, stats] = await Promise.all([q.range(from, from + PAGE_SIZE), privacyStats()]);
  const rows = (data ?? []) as PrivacyRequest[];
  const hasNext = rows.length > PAGE_SIZE;
  const now = nowMs();
  const fresh = hasFreshStepUp(staff);
  const today = new Date(now).toISOString().slice(0, 10);

  return (
    <>
      <PageTitle
        title="Demandes RGPD"
        description="Demandes des personnes sur leurs données : accès, effacement, rectification, opposition. Réponse due dans un mois à compter de la réception (RGPD, art. 12.3), prolongeable de deux mois si la demande est complexe, en prévenant la personne."
        help={<>Vérifiez l&apos;identité du demandeur avant tout envoi (réponse à l&apos;adresse du compte, jamais à une autre). Les données propres à une entreprise (alertes, partenaires, factures) relèvent de l&apos;entreprise : orientez la personne vers elle.</>}
      />

      <StatStrip
        title="Suivi des délais"
        items={[
          { label: "Reçues (12 mois)", value: stats.received },
          { label: "En cours", value: stats.open, tone: stats.open ? "amber" : "slate" },
          { label: "En retard", value: stats.late, tone: stats.late ? "red" : "green", hint: "Échéance d'un mois dépassée" },
          { label: "Délai moyen", value: stats.avgDays == null ? "—" : `${stats.avgDays.toFixed(1)} j`, hint: "Demandes closes sur 12 mois" },
        ]}
      />
      {stats.late > 0 && (
        <p role="alert" className="mb-6 border-l-4 border-red-600 bg-red-50 px-4 py-3 text-sm text-red-900">
          {stats.late} demande(s) ont dépassé le délai légal d&apos;un mois. Traitez-les en priorité ou prévenez la personne de la prolongation et de son motif.
        </p>
      )}

      <Tabs
        current={view}
        items={[
          { key: "ouvertes", label: "À traiter", href: qs(BASE, { vue: "ouvertes" }), count: stats.open },
          { key: "closes", label: "Closes", href: qs(BASE, { vue: "closes" }) },
          { key: "toutes", label: "Toutes", href: qs(BASE, { vue: "toutes" }) },
        ]}
      />

      {error && <p role="alert" className="mb-3 text-sm text-red-700">Lecture impossible : {error.message}</p>}
      <Table caption="Demandes RGPD" head={["Reçue le", "Type", "Personne", "Échéance", "Statut", "Traitement"]} empty={!rows.length}>
        {rows.slice(0, PAGE_SIZE).map((r) => {
          const late = isLate(r, now);
          const left = daysLeft(r.due_at, now);
          return (
            <tr key={r.id} className={late ? "bg-red-50/60" : undefined}>
              <Td className="whitespace-nowrap">{fmtDate(r.received_at)}</Td>
              <Td>{PRIVACY_KIND_LABELS[r.kind]}</Td>
              <Td>
                <span className="font-mono text-xs">{maskEmail(r.requester_email)}</span>
                <span className="block text-xs text-slate-500">{r.user_id ? "compte trouvé" : "sans compte"}</span>
                {r.organization_id && <Link className="block text-xs text-[#1a56cf] hover:underline" href={`/admin/entreprises/${r.organization_id}`}>Entreprise liée</Link>}
              </Td>
              <Td className="whitespace-nowrap">
                {fmtDate(r.due_at)}
                {isOpen(r) && (late ? <span className="mt-1 block"><Pill tone="red">En retard de {-left} j</Pill></span> : <span className="block text-xs text-slate-500">dans {left} j</span>)}
              </Td>
              <Td><Pill tone={STATUS_TONE[r.status]}>{PRIVACY_STATUS_LABELS[r.status]}</Pill>{r.closed_at && <span className="block text-xs text-slate-500">le {fmtDate(r.closed_at)}</span>}</Td>
              <Td className="min-w-[22rem]">
                {r.note && <p className="mb-2 text-xs text-slate-600">{r.note}</p>}
                {isOpen(r) && r.kind === "access" && (
                  fresh ? (
                    <a href={`${BASE}/${r.id}/export`} className="mb-2 inline-flex h-9 items-center rounded-full bg-[#1a56cf] px-4 text-sm font-semibold text-white hover:bg-[#1647ad] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#1a56cf]">
                      Télécharger les données (JSON)
                    </a>
                  ) : (
                    <StaffForm action={confirmIdentity} submit="Confirmer mon identité pour télécharger" tone="secondary" className="mb-2" />
                  )
                )}
                {isOpen(r) && r.kind === "erasure" && (
                  <details className="mb-2 border border-slate-200 p-2">
                    <summary className="cursor-pointer text-sm font-semibold text-red-800">Effacer les données…</summary>
                    <div className="mt-2 text-xs text-slate-700">
                      <p className="font-semibold">Effacé :</p>
                      <ul className="list-disc pl-4">{ERASURE_EFFECTS.erased.map((e) => <li key={e}>{e}</li>)}</ul>
                      <p className="mt-2 font-semibold">Conservé (obligations légales) :</p>
                      <ul className="list-disc pl-4">{ERASURE_EFFECTS.kept.map((e) => <li key={e}>{e}</li>)}</ul>
                    </div>
                    <StaffForm action={erasePrivacySubject} submit="Effacer définitivement" tone="danger" confirm="Effacer définitivement le compte et les données de cette personne ? Cette action ne se défait pas.">
                      <input type="hidden" name="id" value={r.id} />
                    </StaffForm>
                  </details>
                )}
                <StaffForm action={updatePrivacyRequest} submit="Enregistrer" tone="secondary">
                  <input type="hidden" name="id" value={r.id} />
                  <div className="flex flex-wrap gap-2">
                    <label htmlFor={`st-${r.id}`} className="sr-only">Statut</label>
                    <select id={`st-${r.id}`} name="status" defaultValue={r.status} className={inputCls}>
                      {PRIVACY_STATUSES.map((s) => <option key={s} value={s}>{PRIVACY_STATUS_LABELS[s]}</option>)}
                    </select>
                    <label htmlFor={`nt-${r.id}`} className="sr-only">Note (motif obligatoire en cas de refus)</label>
                    <input id={`nt-${r.id}`} name="note" maxLength={2000} placeholder="Note ou motif du refus" className={`${inputCls} w-56`} />
                  </div>
                </StaffForm>
              </Td>
            </tr>
          );
        })}
      </Table>
      <Pager page={page} hasNext={hasNext} href={(p) => qs(BASE, { vue: view, p })} />

      <div className="mt-8">
        <Panel title="Enregistrer une demande" id="new" description="Reçue par mail, courrier ou via l'assistance. L'échéance est calculée à partir de la date de réception.">
          <StaffForm action={createPrivacyRequest} submit="Enregistrer la demande">
            <div className="flex flex-wrap gap-3">
              <div>
                <label htmlFor="kind" className={labelCls}>Type</label>
                <select id="kind" name="kind" required className={inputCls}>
                  {PRIVACY_KINDS.map((k) => <option key={k} value={k}>{PRIVACY_KIND_LABELS[k]}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="email" className={labelCls}>Adresse de la personne</label>
                <input id="email" name="email" type="email" required autoComplete="off" className={`${inputCls} w-72`} />
              </div>
              <div>
                <label htmlFor="received_at" className={labelCls}>Reçue le</label>
                <input id="received_at" name="received_at" type="date" defaultValue={today} max={today} className={inputCls} />
              </div>
              <div>
                <label htmlFor="organization_id" className={labelCls}>Entreprise (identifiant, facultatif)</label>
                <input id="organization_id" name="organization_id" autoComplete="off" className={`${inputCls} w-80 font-mono`} />
              </div>
            </div>
            <label htmlFor="note" className={`${labelCls} mt-3`}>Note (canal, précisions)</label>
            <textarea id="note" name="note" maxLength={2000} rows={2} className={`${inputCls} h-auto w-full rounded-2xl py-2`} />
          </StaffForm>
        </Panel>
      </div>
    </>
  );
}
