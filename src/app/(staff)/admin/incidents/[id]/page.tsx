import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/core/staff/staff";
import { staffDb, fmtDate, isUuid } from "@/core/staff/db";
import { COMPONENT_LABELS, INCIDENT_IMPACT_SHORT, INCIDENT_STATUS_LABELS, type Component, type IncidentImpact, type IncidentStatus } from "@/core/community/shared";
import { SimpleMarkdown } from "@/components/community/simple-markdown";
import { PageTitle, Panel, StatStrip, Pill, inputCls, labelCls } from "../../_ui/ui";
import { IMPACT_TONE, INCIDENT_STATUS_TONE, duration } from "../../_ui/community-labels";
import { StaffForm } from "../../_ui/staff-form";
import { postIncidentUpdate, savePostmortem } from "../../_actions/community";

export const metadata = { title: "Incident" };

type Incident = { id: string; title: string; status: IncidentStatus; impact: IncidentImpact; components: Component[]; started_at: string; resolved_at: string | null; postmortem: string | null; announcement_id: string | null };
type Update = { id: string; status: IncidentStatus; body: string; created_at: string };

export default async function IncidentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  await requireStaff("incidents.manage", `/admin/incidents/${id}`);
  const db = staffDb();
  const [{ data: inc }, { data: ups }] = await Promise.all([
    db.from("incidents").select("id, title, status, impact, components, started_at, resolved_at, postmortem, announcement_id").eq("id", id).maybeSingle(),
    db.from("incident_updates").select("id, status, body, created_at").eq("incident_id", id).order("created_at", { ascending: false }),
  ]);
  if (!inc) notFound();
  const i = inc as Incident;
  const updates = (ups ?? []) as Update[];
  const resolved = i.status === "resolved";

  return (
    <>
      <p className="mb-2 text-sm"><Link href="/admin/incidents" className="text-[#1a56cf] hover:underline">← Tous les incidents</Link></p>
      <PageTitle
        title={i.title}
        description={`Services touchés : ${i.components.map((c) => COMPONENT_LABELS[c]?.label ?? c).join(", ")}.`}
      />
      <StatStrip
        items={[
          { label: "État", value: <Pill tone={INCIDENT_STATUS_TONE[i.status]}>{INCIDENT_STATUS_LABELS[i.status]}</Pill> },
          { label: "Impact", value: <Pill tone={IMPACT_TONE[i.impact]}>{INCIDENT_IMPACT_SHORT[i.impact]}</Pill> },
          { label: "Début", value: <span className="text-base">{fmtDate(i.started_at)}</span> },
          { label: resolved ? "Durée" : "En cours depuis", value: <span className="text-base">{duration(i.started_at, i.resolved_at)}</span>, hint: resolved ? `résolu le ${fmtDate(i.resolved_at)}` : undefined },
          { label: "Bandeau des consoles", value: <span className="text-base">{i.announcement_id ? (resolved ? "Retiré" : "Affiché") : "Aucun"}</span> },
        ]}
      />

      {!resolved && (
        <Panel title="Publier une mise à jour" id="update" description="Publiée sur /statut et reprise dans le bandeau des consoles. Choisir « Résolu » clôt l'incident et retire le bandeau.">
          <StaffForm action={postIncidentUpdate} submit="Publier la mise à jour">
            <input type="hidden" name="id" value={i.id} />
            <fieldset>
              <legend className={labelCls}>Nouvel état</legend>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(INCIDENT_STATUS_LABELS) as IncidentStatus[]).map((s) => (
                  <label key={s} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm has-[:checked]:border-[#1a56cf] has-[:checked]:bg-[#eef3fd]">
                    <input type="radio" name="status" value={s} defaultChecked={s === i.status} required className="h-4 w-4 accent-[#1a56cf]" />
                    {INCIDENT_STATUS_LABELS[s]}
                  </label>
                ))}
              </div>
            </fieldset>
            <label htmlFor="up-body" className={`${labelCls} mt-3`}>Message public</label>
            <textarea id="up-body" name="body" required minLength={3} maxLength={4000} rows={4} className={`${inputCls} h-auto w-full py-2`} placeholder="Ce qui a changé depuis le dernier message, ce que le client peut faire, quand aura lieu le prochain point." />
          </StaffForm>
        </Panel>
      )}

      {resolved && (
        <Panel title="Bilan de l'incident" id="bilan" description="Publié sous l'incident sur /statut. Ce qui s'est passé, l'effet pour les clients, la cause, ce qui est fait pour éviter que cela se reproduise. Sans nom de personne ni donnée interne.">
          <StaffForm action={savePostmortem} submit={i.postmortem ? "Mettre à jour le bilan" : "Publier le bilan"}>
            <input type="hidden" name="id" value={i.id} />
            <label htmlFor="pm" className={labelCls}>Bilan (mise en forme simple : paragraphes, listes « - », **gras**)</label>
            <textarea id="pm" name="postmortem" rows={10} maxLength={8000} defaultValue={i.postmortem ?? ""} className={`${inputCls} h-auto w-full py-2 font-mono text-[13px]`} />
          </StaffForm>
          {i.postmortem && (
            <div className="mt-4 rounded-xl border border-dashed border-slate-300 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Version publiée</p>
              <SimpleMarkdown source={i.postmortem} className="mt-2 text-sm leading-relaxed text-slate-700" />
            </div>
          )}
        </Panel>
      )}

      <Panel title="Historique public" id="timeline" description="Messages publiés, du plus récent au plus ancien.">
        {updates.length ? (
          <ol className="relative space-y-5 border-l border-slate-200 pl-5">
            {updates.map((u) => (
              <li key={u.id}>
                <span aria-hidden className="absolute -left-[5px] mt-1.5 h-2.5 w-2.5 rounded-full bg-[#1a56cf]" />
                <p className="flex flex-wrap items-center gap-2 text-sm">
                  <Pill tone={INCIDENT_STATUS_TONE[u.status]}>{INCIDENT_STATUS_LABELS[u.status]}</Pill>
                  <time dateTime={u.created_at} className="text-slate-500">{fmtDate(u.created_at)}</time>
                </p>
                <p className="mt-1 whitespace-pre-line text-sm text-slate-800">{u.body}</p>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-slate-400">Aucun message publié.</p>
        )}
      </Panel>
    </>
  );
}
