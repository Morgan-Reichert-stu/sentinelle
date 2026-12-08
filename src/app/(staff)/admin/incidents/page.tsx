import Link from "next/link";
import { requireStaff } from "@/core/staff/staff";
import { staffDb, fmtDate, nowMs } from "@/core/staff/db";
import { COMPONENT_LABELS, COMPONENTS, INCIDENT_IMPACT_LABELS, INCIDENT_IMPACT_SHORT, INCIDENT_STATUS_LABELS, type Component, type IncidentImpact, type IncidentStatus } from "@/core/community/shared";
import { PageTitle, Panel, StatStrip, Table, Td, Pill, ButtonLink, inputCls, labelCls } from "../_ui/ui";
import { IMPACT_TONE, INCIDENT_STATUS_TONE, duration } from "../_ui/community-labels";
import { StaffForm } from "../_ui/staff-form";
import { declareIncident } from "../_actions/community";

export const metadata = { title: "État du service" };

type Incident = { id: string; title: string; status: IncidentStatus; impact: IncidentImpact; components: Component[]; started_at: string; resolved_at: string | null; postmortem: string | null; announcement_id: string | null };

export default async function IncidentsPage() {
  await requireStaff("incidents.manage", "/admin/incidents");
  const { data, error } = await staffDb()
    .from("incidents")
    .select("id, title, status, impact, components, started_at, resolved_at, postmortem, announcement_id")
    .order("started_at", { ascending: false })
    .limit(100);
  const all = (data ?? []) as Incident[];
  const open = all.filter((i) => i.status !== "resolved");
  const since90 = nowMs() - 90 * 86_400_000;
  const recent = all.filter((i) => new Date(i.started_at).getTime() >= since90);
  const missingPm = all.filter((i) => i.status === "resolved" && !i.postmortem && (i.impact !== "minor"));

  return (
    <>
      <PageTitle
        title="État du service"
        description="Incidents publiés sur la page publique « État du service » (/statut). Déclarer un incident affiche aussi un bandeau « Incident » dans les consoles des entreprises et des partenaires ; il est retiré à la résolution."
        help="Chaque message est public : décrivez l'effet pour le client (ce qui ne marche pas, ce qu'il peut faire en attendant), jamais un nom de client, une adresse, une donnée interne ni une cause non confirmée. Après un incident majeur ou critique, publiez un bilan."
        actions={<ButtonLink href="/statut">Voir la page publique</ButtonLink>}
      />

      <StatStrip
        items={[
          { label: "Incidents en cours", value: open.length, tone: open.length ? "red" : "green", hint: open.length ? "visibles sur /statut" : "tous les services fonctionnent" },
          { label: "Sur 90 jours", value: recent.length, hint: "affichés dans l'historique public" },
          { label: "Bilans à rédiger", value: missingPm.length, tone: missingPm.length ? "amber" : "slate", hint: "incidents majeurs ou critiques résolus" },
        ]}
      />

      <Panel title="Déclarer un incident" id="declare" description="Le premier message est publié tel quel sur la page publique et dans le bandeau des consoles.">
        <StaffForm action={declareIncident} submit="Déclarer l'incident" confirm="Publier cet incident sur la page publique et dans le bandeau des consoles ?">
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="lg:col-span-2">
              <label htmlFor="inc-title" className={labelCls}>Titre public</label>
              <input id="inc-title" name="title" required minLength={3} maxLength={140} className={`${inputCls} w-full`} placeholder="Ex. : Envoi des codes de connexion ralenti" aria-describedby="inc-title-hint" />
              <p id="inc-title-hint" className="mt-1 text-xs text-slate-500">Ce qui est touché, vu du client. Pas de cause supposée.</p>
            </div>
            <div>
              <label htmlFor="inc-impact" className={labelCls}>Impact</label>
              <select id="inc-impact" name="impact" className={`${inputCls} w-full`} defaultValue="minor">
                {(Object.keys(INCIDENT_IMPACT_LABELS) as IncidentImpact[]).map((k) => <option key={k} value={k}>{INCIDENT_IMPACT_LABELS[k]}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="inc-start" className={labelCls}>Début (vide = maintenant, heure de Paris)</label>
              <input id="inc-start" name="started_at" type="datetime-local" className={`${inputCls} w-full`} />
            </div>
            <fieldset className="lg:col-span-2">
              <legend className={labelCls}>Services touchés (au moins un)</legend>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {COMPONENTS.map((c) => (
                  <label key={c} className="flex items-start gap-2 rounded-lg border border-slate-200 p-2.5 text-sm">
                    <input type="checkbox" name="components" value={c} className="mt-0.5 h-4 w-4 accent-[#1a56cf]" />
                    <span>
                      <span className="font-medium text-slate-800">{COMPONENT_LABELS[c].label}</span>
                      <span className="block text-xs text-slate-500">{COMPONENT_LABELS[c].hint}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="lg:col-span-2">
              <label htmlFor="inc-body" className={labelCls}>Premier message public</label>
              <textarea id="inc-body" name="body" required minLength={3} maxLength={4000} rows={4} className={`${inputCls} h-auto w-full py-2`} placeholder="Nous constatons… Nos équipes analysent… En attendant, vous pouvez…" />
            </div>
          </div>
        </StaffForm>
      </Panel>

      <Panel title="Incidents" id="list" flush description={error ? "Lecture impossible : la migration 0035 est-elle appliquée ?" : "Les 100 derniers, du plus récent au plus ancien."}>
        <Table caption="Incidents" head={["Titre", "Impact", "État", "Services", "Début", "Durée", "Bilan"]} empty={!all.length}>
          {all.map((i) => (
            <tr key={i.id}>
              <Td className="max-w-sm">
                <Link href={`/admin/incidents/${i.id}`} className="font-medium text-[#0d2556] hover:underline">{i.title}</Link>
                {i.status !== "resolved" && !i.announcement_id && <span className="mt-0.5 block text-xs text-amber-700">Sans bandeau dans les consoles</span>}
              </Td>
              <Td><Pill tone={IMPACT_TONE[i.impact]}>{INCIDENT_IMPACT_SHORT[i.impact]}</Pill></Td>
              <Td><Pill tone={INCIDENT_STATUS_TONE[i.status]}>{INCIDENT_STATUS_LABELS[i.status]}</Pill></Td>
              <Td className="text-xs">{i.components.map((c) => COMPONENT_LABELS[c]?.label ?? c).join(", ")}</Td>
              <Td>{fmtDate(i.started_at)}</Td>
              <Td>{duration(i.started_at, i.resolved_at)}{!i.resolved_at && " (en cours)"}</Td>
              <Td>{i.status !== "resolved" ? "—" : i.postmortem ? <Pill tone="green">Publié</Pill> : <Link href={`/admin/incidents/${i.id}#bilan`} className="text-sm font-medium text-[#1a56cf] hover:underline">À rédiger</Link>}</Td>
            </tr>
          ))}
        </Table>
      </Panel>
    </>
  );
}
