import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff, logStaff } from "@/core/staff/staff";
import { staffDb, fmtDate, isUuid } from "@/core/staff/db";
import { can, sanctionPermission, SANCTION_KINDS, SANCTION_LABELS, type SanctionKind } from "@/core/staff/permissions";
import { APPEAL_STATUS_LABELS, type Appeal } from "@/core/moderation/appeals";
import { listTemplates } from "@/core/moderation/templates";
import type { Sanction } from "@/core/staff/sanctions";
import { PageTitle, Panel, Pill, SANCTION_TONE, inputCls, labelCls, type PillTone } from "../../_ui/ui";
import { StaffForm } from "../../_ui/staff-form";
import { TemplatePicker } from "../../_ui/moderation-template-picker";
import { decideAppealAction } from "../../_actions/moderation-plus";

export const metadata = { title: "Appel d'une sanction" };

const APPEAL_TONE: Record<string, PillTone> = { pending: "amber", upheld: "slate", overturned: "green", partially: "blue" };
const SEVERITY: Record<SanctionKind, number> = { warning: 1, network_restricted: 2, suspended: 3, banned: 4 };

export default async function AppealDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const staff = await requireStaff("moderation.read", `/admin/appels/${id}`);
  if (!isUuid(id)) notFound();
  const db = staffDb();
  const { data: a } = await db.from("sanction_appeals").select("*").eq("id", id).maybeSingle();
  if (!a) notFound();
  const appeal = a as Appeal;
  const [{ data: s }, { data: org }, { data: others }, decisions] = await Promise.all([
    db.from("org_sanctions").select("*").eq("id", appeal.sanction_id).maybeSingle(),
    db.from("organizations").select("id, name").eq("id", appeal.organization_id).maybeSingle(),
    db.from("sanction_appeals").select("id, status, created_at").eq("organization_id", appeal.organization_id).neq("id", id).order("created_at", { ascending: false }).limit(10),
    listTemplates("decision"),
  ]);
  const sanction = s as Sanction | null;
  await logStaff("appeal.viewed", { type: "sanction_appeal", id }, { organization_id: appeal.organization_id }, staff.userId);

  const active = !!sanction && !sanction.lifted_at && (!sanction.expires_at || new Date(sanction.expires_at) > new Date());
  const isAuthor = !!sanction?.created_by && sanction.created_by === staff.userId;
  const mayDecide = appeal.status === "pending" && can(staff.role, "appeals.decide") && !isAuthor;
  const lighter = sanction ? SANCTION_KINDS.filter((k) => SEVERITY[k] <= SEVERITY[sanction.kind] && can(staff.role, sanctionPermission(k, false))) : [];

  return (
    <>
      <p className="mb-2 text-sm"><Link href="/admin/appels" className="text-[#1a56cf] hover:underline">← Appels des sanctions</Link></p>
      <PageTitle
        title={`Appel de ${org?.name ?? "l'entreprise"}`}
        description={`Déposé le ${fmtDate(appeal.created_at)}. Cette consultation est inscrite au journal de l'équipe.`}
        actions={<Pill tone={APPEAL_TONE[appeal.status]}>{APPEAL_STATUS_LABELS[appeal.status]}</Pill>}
      />

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Sanction d'origine" id="sanction">
          {sanction ? (
            <dl className="grid grid-cols-[9rem_1fr] gap-x-4 gap-y-2 text-sm">
              <dt className="text-slate-500">Type</dt><dd><Pill tone={SANCTION_TONE[sanction.kind]}>{SANCTION_LABELS[sanction.kind]}</Pill></dd>
              <dt className="text-slate-500">Motif</dt><dd className="whitespace-pre-line">{sanction.reason}</dd>
              <dt className="text-slate-500">Posée le</dt><dd>{fmtDate(sanction.created_at)}</dd>
              <dt className="text-slate-500">Fin</dt><dd>{sanction.expires_at ? fmtDate(sanction.expires_at) : "sans fin"}</dd>
              <dt className="text-slate-500">État</dt><dd>{sanction.lifted_at ? `levée le ${fmtDate(sanction.lifted_at)}` : active ? <Pill tone="red">active</Pill> : "expirée"}</dd>
            </dl>
          ) : (
            <p className="text-sm text-slate-500">Sanction introuvable.</p>
          )}
          {org && <p className="mt-4 text-sm"><Link href={`/admin/entreprises/${org.id}#sanctions`} className="font-medium text-[#1a56cf] hover:underline">Dossier de l&apos;entreprise</Link></p>}
        </Panel>

        <Panel title="Demande de l'entreprise" id="demande">
          <p className="whitespace-pre-line text-sm text-slate-800">{appeal.message}</p>
          {!!others?.length && (
            <p className="mt-4 text-xs text-slate-500">
              Autres appels de cette entreprise : {others.map((o) => `${APPEAL_STATUS_LABELS[o.status as string] ?? o.status} (${fmtDate(o.created_at as string)})`).join(" · ")}
            </p>
          )}
        </Panel>
      </div>

      {appeal.status !== "pending" ? (
        <Panel title="Décision" id="decision">
          <p className="text-sm"><strong>{APPEAL_STATUS_LABELS[appeal.status]}</strong> le {fmtDate(appeal.decided_at)}.</p>
          {appeal.decision_note && <p className="mt-2 whitespace-pre-line text-sm text-slate-700">{appeal.decision_note}</p>}
        </Panel>
      ) : isAuthor ? (
        <Panel title="Décision" id="decision">
          <p className="text-sm text-slate-700">Vous avez posé cette sanction : un autre membre de l&apos;équipe (administrateur) doit trancher cet appel.</p>
        </Panel>
      ) : !mayDecide ? (
        <Panel title="Décision" id="decision">
          <p className="text-sm text-slate-700">Trancher un appel est réservé aux administrateurs.</p>
        </Panel>
      ) : (
        <Panel title="Trancher l'appel" id="decision" description="La note est envoyée à l'entreprise (sans votre nom). Annuler ou alléger demande un nouveau code de double authentification.">
          <StaffForm action={decideAppealAction} submit="Enregistrer la décision" confirm="Enregistrer cette décision ? Elle est communiquée à l'entreprise.">
            <input type="hidden" name="id" value={appeal.id} />
            <fieldset>
              <legend className={labelCls}>Décision</legend>
              <div className="flex flex-wrap gap-4 text-sm">
                <label className="flex items-center gap-2"><input type="radio" name="decision" value="upheld" required /> Maintenir la sanction</label>
                <label className="flex items-center gap-2"><input type="radio" name="decision" value="overturned" /> Annuler (lever la sanction)</label>
                {active && <label className="flex items-center gap-2"><input type="radio" name="decision" value="partially" /> Alléger</label>}
              </div>
            </fieldset>
            {active && sanction && (
              <fieldset className="mt-4 border-l-4 border-slate-200 pl-4">
                <legend className="text-sm font-medium text-slate-800">Si vous allégez</legend>
                <p className="mb-2 text-xs text-slate-500">Une sanction moins lourde, ou la même avec une fin plus proche.</p>
                <div className="flex flex-wrap gap-3">
                  <div>
                    <label htmlFor="lighter_kind" className="mb-1 block text-xs text-slate-600">Nouvelle sanction</label>
                    <select id="lighter_kind" name="lighter_kind" defaultValue={lighter.find((k) => k !== sanction.kind) ?? sanction.kind} className={inputCls}>
                      {lighter.map((k) => <option key={k} value={k}>{SANCTION_LABELS[k]}{k === sanction.kind ? " (même type)" : ""}</option>)}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="lighter_expires_at" className="mb-1 block text-xs text-slate-600">Nouvelle fin (facultatif)</label>
                    <input id="lighter_expires_at" name="lighter_expires_at" type="datetime-local" className={inputCls} />
                  </div>
                </div>
              </fieldset>
            )}
            <div className="mt-4">
              <TemplatePicker templates={decisions} targetId="appeal-note" label="Partir d'un modèle de décision" />
              <label htmlFor="appeal-note" className={labelCls}>Réponse motivée à l&apos;entreprise</label>
              <textarea id="appeal-note" name="note" required minLength={10} maxLength={2000} rows={4} className={`${inputCls} h-auto w-full py-2`} />
            </div>
          </StaffForm>
        </Panel>
      )}
    </>
  );
}
