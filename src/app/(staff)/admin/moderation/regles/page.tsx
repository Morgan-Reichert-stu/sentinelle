import { requireStaff } from "@/core/staff/staff";
import { can, SANCTION_KINDS, SANCTION_LABELS } from "@/core/staff/permissions";
import { fmtDate } from "@/core/staff/db";
import { listTemplates, type ModerationTemplate } from "@/core/moderation/templates";
import { ACTION_LABELS, ESCALATION_ACTIONS, describeCondition, listEscalationRules, type EscalationRule } from "@/core/moderation/escalation";
import { PageTitle, Panel, Pill, Tabs, Table, Td, SANCTION_TONE, inputCls, labelCls, sp } from "../../_ui/ui";
import { StaffForm } from "../../_ui/staff-form";
import { deleteEscalationRule, deleteTemplate, saveEscalationRule, saveTemplate, toggleEscalationRule } from "../../_actions/moderation-plus";

export const metadata = { title: "Modèles et escalade" };

const TABS = ["decisions", "motifs", "escalade"] as const;
type Tab = (typeof TABS)[number];

export default async function ModerationRulesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const staff = await requireStaff("moderation.read", "/admin/moderation/regles");
  const params = await searchParams;
  const tab: Tab = (TABS as readonly string[]).includes(sp(params.tab)) ? (sp(params.tab) as Tab) : "decisions";
  const [templates, rules] = await Promise.all([listTemplates(), listEscalationRules()]);
  const decisions = templates.filter((t) => t.kind === "decision");
  const motifs = templates.filter((t) => t.kind === "motif");
  const editTemplates = can(staff.role, "tickets.templates");
  const editRules = can(staff.role, "escalation.manage");

  return (
    <>
      <PageTitle
        title="Modèles et escalade"
        description="Textes types pour motiver vite et de façon homogène, et seuils qui préviennent l'équipe quand une entreprise est signalée plusieurs fois."
        help={
          <>
            Les <strong>modèles de décisions</strong> pré-remplissent la note de traitement d&apos;un signalement et la réponse à un appel. Les <strong>motifs</strong> pré-remplissent le motif d&apos;une sanction
            (communiqué à l&apos;entreprise). Les <strong>règles d&apos;escalade</strong> sont appliquées par la tâche planifiée de modération et à chaque signalement de la communauté, une seule fois par fenêtre.
          </>
        }
      />
      <Tabs
        current={tab}
        items={[
          { key: "decisions", label: "Modèles de décisions", href: "/admin/moderation/regles?tab=decisions", count: decisions.length },
          { key: "motifs", label: "Motifs", href: "/admin/moderation/regles?tab=motifs", count: motifs.length },
          { key: "escalade", label: "Escalade", href: "/admin/moderation/regles?tab=escalade", count: rules.filter((r) => r.enabled).length },
        ]}
      />

      {tab === "decisions" && <TemplateSection kind="decision" list={decisions} editable={editTemplates} />}
      {tab === "motifs" && <TemplateSection kind="motif" list={motifs} editable={editTemplates} />}
      {tab === "escalade" && <EscalationSection rules={rules} editable={editRules} />}
    </>
  );
}

function TemplateFields({ t, kind }: { t?: ModerationTemplate; kind: "decision" | "motif" }) {
  const p = t ? `t-${t.id}` : `new-${kind}`;
  return (
    <>
      <input type="hidden" name="kind" value={kind} />
      {t && <input type="hidden" name="id" value={t.id} />}
      <div className="flex flex-wrap gap-3">
        <div className="min-w-64 flex-1">
          <label htmlFor={`${p}-title`} className={labelCls}>Titre</label>
          <input id={`${p}-title`} name="title" required minLength={3} maxLength={120} defaultValue={t?.title} className={`${inputCls} w-full`} />
        </div>
        {kind === "motif" && (
          <div>
            <label htmlFor={`${p}-kind`} className={labelCls}>Sanction suggérée</label>
            <select id={`${p}-kind`} name="sanction_kind" defaultValue={t?.sanction_kind ?? ""} className={inputCls}>
              <option value="">Aucune</option>
              {SANCTION_KINDS.map((k) => <option key={k} value={k}>{SANCTION_LABELS[k]}</option>)}
            </select>
          </div>
        )}
      </div>
      <label htmlFor={`${p}-body`} className={`${labelCls} mt-3`}>{kind === "motif" ? "Motif (communiqué à l'entreprise)" : "Texte de la décision"}</label>
      <textarea id={`${p}-body`} name="body" required minLength={3} maxLength={2000} rows={3} defaultValue={t?.body} className={`${inputCls} h-auto w-full py-2`} />
    </>
  );
}

function TemplateSection({ kind, list, editable }: { kind: "decision" | "motif"; list: ModerationTemplate[]; editable: boolean }) {
  const noun = kind === "motif" ? "motif" : "modèle de décision";
  return (
    <>
      <Panel
        title={kind === "motif" ? "Motifs de sanction" : "Modèles de décisions"}
        id={`list-${kind}`}
        description={editable ? undefined : "Lecture seule : la modification des modèles est réservée aux administrateurs."}
        flush
      >
        {list.length === 0 && <p className="px-6 pb-6 text-sm text-slate-500">Aucun {noun} pour l&apos;instant.</p>}
        <ul className="divide-y divide-slate-200 border-t border-slate-200">
          {list.map((t) => (
            <li key={t.id} className="px-6 py-4">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-semibold text-slate-900">{t.title}</h3>
                {t.sanction_kind && <Pill tone={SANCTION_TONE[t.sanction_kind]}>{SANCTION_LABELS[t.sanction_kind]}</Pill>}
                <span className="text-xs text-slate-500">modifié le {fmtDate(t.updated_at)}</span>
              </div>
              <p className="mt-1 whitespace-pre-line text-sm text-slate-700">{t.body}</p>
              {editable && (
                <details className="mt-2">
                  <summary className="cursor-pointer text-sm font-medium text-[#1a56cf] hover:underline">Modifier ou supprimer</summary>
                  <div className="mt-3 flex flex-wrap items-start gap-6">
                    <StaffForm action={saveTemplate} submit="Enregistrer" className="min-w-80 flex-1">
                      <TemplateFields t={t} kind={kind} />
                    </StaffForm>
                    <StaffForm action={deleteTemplate} submit="Supprimer" tone="danger" confirm={`Supprimer « ${t.title} » ?`}>
                      <input type="hidden" name="id" value={t.id} />
                    </StaffForm>
                  </div>
                </details>
              )}
            </li>
          ))}
        </ul>
      </Panel>
      {editable && (
        <Panel title={kind === "motif" ? "Nouveau motif" : "Nouveau modèle de décision"} id={`new-${kind}`} description="Sans donnée personnelle ni nom d'entreprise : un modèle sert pour tous les dossiers.">
          <StaffForm action={saveTemplate} submit="Créer">
            <TemplateFields kind={kind} />
          </StaffForm>
        </Panel>
      )}
    </>
  );
}

function RuleFields({ r }: { r?: EscalationRule }) {
  const p = r ? `r-${r.id}` : "new-rule";
  return (
    <>
      {r && <input type="hidden" name="id" value={r.id} />}
      <label htmlFor={`${p}-name`} className={labelCls}>Nom</label>
      <input id={`${p}-name`} name="name" required minLength={3} maxLength={120} defaultValue={r?.name} className={`${inputCls} w-full`} />
      <fieldset className="mt-3">
        <legend className={labelCls}>Condition (signalements de la communauté, pour une même entreprise)</legend>
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor={`${p}-count`} className="mb-1 block text-xs text-slate-600">Au moins</label>
            <input id={`${p}-count`} name="count" type="number" min={1} max={1000} required defaultValue={r?.condition.count ?? 3} className={`${inputCls} w-24`} />
          </div>
          <div>
            <label htmlFor={`${p}-sev`} className="mb-1 block text-xs text-slate-600">Gravité minimale</label>
            <select id={`${p}-sev`} name="severity" defaultValue={r?.condition.severity ?? "high"} className={inputCls}>
              <option value="high">Élevée</option>
              <option value="medium">Moyenne</option>
              <option value="low">Faible</option>
            </select>
          </div>
          <div>
            <label htmlFor={`${p}-win`} className="mb-1 block text-xs text-slate-600">En (heures)</label>
            <input id={`${p}-win`} name="window_hours" type="number" min={1} max={720} required defaultValue={r?.condition.window_hours ?? 24} className={`${inputCls} w-24`} />
          </div>
          <div>
            <label htmlFor={`${p}-act`} className="mb-1 block text-xs text-slate-600">Alors</label>
            <select id={`${p}-act`} name="action" defaultValue={r?.action ?? "notify_admins"} className={inputCls}>
              {ESCALATION_ACTIONS.map((a) => <option key={a} value={a}>{ACTION_LABELS[a]}</option>)}
            </select>
          </div>
        </div>
      </fieldset>
    </>
  );
}

function EscalationSection({ rules, editable }: { rules: EscalationRule[]; editable: boolean }) {
  return (
    <>
      <Table caption="Règles d'escalade automatiques" head={["Règle", "Condition", "Action", "État", "Modifiée le", ""]} empty={!rules.length}>
        {rules.map((r) => (
          <tr key={r.id}>
            <Td className="font-medium">{r.name}</Td>
            <Td>{describeCondition(r.condition)}</Td>
            <Td>{ACTION_LABELS[r.action]}</Td>
            <Td>{r.enabled ? <Pill tone="green">active</Pill> : <Pill>désactivée</Pill>}</Td>
            <Td className="whitespace-nowrap">{fmtDate(r.updated_at)}</Td>
            <Td>
              {editable && (
                <StaffForm action={toggleEscalationRule} submit={r.enabled ? "Désactiver" : "Activer"} tone="secondary" className="[&>div]:mt-0">
                  <input type="hidden" name="id" value={r.id} />
                  <input type="hidden" name="enabled" value={r.enabled ? "false" : "true"} />
                </StaffForm>
              )}
            </Td>
          </tr>
        ))}
      </Table>
      {!editable && <p className="mt-3 text-sm text-slate-600">Lecture seule : le réglage des seuils est réservé aux administrateurs.</p>}
      {editable && (
        <>
          <div className="mt-8 space-y-3">
            {rules.map((r) => (
              <details key={r.id} className="border border-slate-200 bg-white px-6 py-4">
                <summary className="cursor-pointer font-medium text-[#1a56cf] hover:underline">Modifier « {r.name} »</summary>
                <div className="mt-3 flex flex-wrap items-start gap-6">
                  <StaffForm action={saveEscalationRule} submit="Enregistrer" className="min-w-80 flex-1">
                    <RuleFields r={r} />
                  </StaffForm>
                  <StaffForm action={deleteEscalationRule} submit="Supprimer" tone="danger" confirm={`Supprimer la règle « ${r.name} » ?`}>
                    <input type="hidden" name="id" value={r.id} />
                  </StaffForm>
                </div>
              </details>
            ))}
          </div>
          <Panel title="Nouvelle règle d'escalade" id="new-rule" description="Une règle ne se déclenche qu'une fois par entreprise et par fenêtre, même si les signalements continuent.">
            <StaffForm action={saveEscalationRule} submit="Créer la règle">
              <RuleFields />
            </StaffForm>
          </Panel>
        </>
      )}
    </>
  );
}
