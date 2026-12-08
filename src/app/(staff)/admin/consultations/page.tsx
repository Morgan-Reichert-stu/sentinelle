import Link from "next/link";
import { requireStaff } from "@/core/staff/staff";
import { can } from "@/core/staff/permissions";
import { staffDb, fmtDate } from "@/core/staff/db";
import { AUDIENCE_SHORT, SURVEY_STATUS_LABELS, type Audience, type SurveyStatus } from "@/core/community/shared";
import { isLive } from "@/core/community/surveys";
import { PageTitle, Panel, StatStrip, Table, Td, Pill, Tabs, ButtonLink, sp, qs, type PillTone } from "../_ui/ui";
import { StaffForm } from "../_ui/staff-form";
import { setSurveyStatus } from "../_actions/community";

export const metadata = { title: "Consultations" };

type Row = { id: string; title: string; audience: Audience; status: SurveyStatus; anonymous: boolean; opens_at: string | null; closes_at: string | null; created_at: string; questions: unknown[] };

const STATUS_TONE: Record<SurveyStatus, PillTone> = { draft: "slate", open: "green", closed: "blue" };

/** Taux de réponse : réponses / comptes actifs du public visé. */
function rate(n: number, audience: Audience, sizes: Map<string, number>) {
  const pop = audience === "all" ? (sizes.get("companies") ?? 0) + (sizes.get("partners") ?? 0) : sizes.get(audience) ?? 0;
  if (!pop) return "—";
  return `${Math.min(100, Math.round((n / pop) * 1000) / 10).toLocaleString("fr-FR")} %`;
}

export default async function SurveysPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const staff = await requireStaff("surveys.read", "/admin/consultations");
  const manage = can(staff.role, "surveys.manage");
  const wanted = sp((await searchParams).tab);
  const tab = (["draft", "open", "closed"] as const).find((t) => t === wanted) ?? "all";
  const db = staffDb();

  const [{ data, error }, { data: counts }, { data: sizes }] = await Promise.all([
    db.from("surveys").select("id, title, audience, status, anonymous, opens_at, closes_at, created_at, questions").order("created_at", { ascending: false }).limit(200),
    db.rpc("staff_survey_counts"),
    db.rpc("staff_survey_audience_sizes"),
  ]);
  const all = (data ?? []) as Row[];
  const n = new Map(((counts ?? []) as { survey_id: string; n: number }[]).map((c) => [c.survey_id, Number(c.n)]));
  const pop = new Map(((sizes ?? []) as { audience: string; n: number }[]).map((s) => [s.audience, Number(s.n)]));
  const list = tab === "all" ? all : all.filter((s) => s.status === tab);
  const by = (st: SurveyStatus) => all.filter((s) => s.status === st).length;
  const total = [...n.values()].reduce((a, b) => a + b, 0);

  return (
    <>
      <PageTitle
        title="Consultations"
        description="Sondages courts lancés auprès des entreprises et des partenaires. Ouverte, une consultation s'affiche dans un encart « Votre avis compte » en haut de leur console, jusqu'à ce que la personne réponde ou que la consultation ferme."
        help={
          <>
            Une seule réponse par personne et par consultation. En mode anonyme, ni l&apos;entreprise ni la personne ne sont enregistrées et l&apos;heure est arrondie au jour.
            Le taux de réponse rapporte les réponses aux comptes actifs du public visé.
            {!manage && " Votre niveau permet de lire les résultats ; lancer, modifier ou exporter demande le niveau Administration."}
          </>
        }
        actions={manage ? <ButtonLink href="/admin/consultations/nouvelle" tone="primary">Nouvelle consultation</ButtonLink> : undefined}
      />

      <StatStrip
        items={[
          { label: "Ouvertes", value: by("open"), hint: "visibles par leur public", tone: by("open") ? "green" : "slate" },
          { label: "Brouillons", value: by("draft"), hint: "pas encore lancées" },
          { label: "Fermées", value: by("closed"), hint: "résultats consultables" },
          { label: "Réponses reçues", value: total.toLocaleString("fr-FR"), hint: "toutes consultations" },
        ]}
      />

      <Tabs
        current={tab}
        items={[
          { key: "all", label: "Toutes", href: "/admin/consultations", count: all.length },
          { key: "open", label: "Ouvertes", href: qs("/admin/consultations", { tab: "open" }), count: by("open") },
          { key: "draft", label: "Brouillons", href: qs("/admin/consultations", { tab: "draft" }), count: by("draft") },
          { key: "closed", label: "Fermées", href: qs("/admin/consultations", { tab: "closed" }), count: by("closed") },
        ]}
      />

      <Panel title="Liste des consultations" id="list" flush description={error ? "Lecture impossible : la migration 0035 est-elle appliquée ?" : "Les plus récentes d'abord."}>
        <Table caption="Consultations" head={["Titre", "Public", "État", "Réponses", "Taux", "Ouverture", "Clôture", ""]} empty={!list.length}>
          {list.map((s) => {
            const count = n.get(s.id) ?? 0;
            const expired = s.status === "open" && !isLive(s);
            return (
              <tr key={s.id}>
                <Td className="max-w-sm">
                  <Link href={`/admin/consultations/${s.id}`} className="font-medium text-[#0d2556] hover:underline">{s.title}</Link>
                  <span className="mt-0.5 block text-xs text-slate-500">{s.questions?.length ?? 0} question(s){s.anonymous ? " · anonyme" : " · nominative"}</span>
                </Td>
                <Td>{AUDIENCE_SHORT[s.audience]}</Td>
                <Td>
                  <Pill tone={expired ? "amber" : STATUS_TONE[s.status]}>{expired ? "Échue" : SURVEY_STATUS_LABELS[s.status]}</Pill>
                </Td>
                <Td>{count.toLocaleString("fr-FR")}</Td>
                <Td>{s.status === "draft" ? "—" : rate(count, s.audience, pop)}</Td>
                <Td>{fmtDate(s.opens_at)}</Td>
                <Td>{fmtDate(s.closes_at)}</Td>
                <Td>
                  <div className="flex flex-col items-start gap-1">
                    <Link href={`/admin/consultations/${s.id}`} className="text-sm font-medium text-[#1a56cf] hover:underline">Résultats<span className="sr-only"> de « {s.title} »</span></Link>
                    {manage && <Link href={`/admin/consultations/${s.id}/modifier`} className="text-sm font-medium text-[#1a56cf] hover:underline">Modifier<span className="sr-only"> « {s.title} »</span></Link>}
                    {manage && (s.status !== "open" || expired) && (
                      <StaffForm action={setSurveyStatus} submit={s.status === "draft" ? "Ouvrir" : "Rouvrir"} confirm={s.status === "draft" ? "Ouvrir la consultation ? Le questionnaire sera figé et l'encart s'affichera chez le public visé." : undefined}>
                        <input type="hidden" name="id" value={s.id} />
                        <input type="hidden" name="op" value="open" />
                      </StaffForm>
                    )}
                    {manage && s.status === "open" && !expired && (
                      <StaffForm action={setSurveyStatus} submit="Fermer" tone="secondary" confirm="Fermer la consultation ? Plus aucune réponse ne sera acceptée.">
                        <input type="hidden" name="id" value={s.id} />
                        <input type="hidden" name="op" value="close" />
                      </StaffForm>
                    )}
                  </div>
                </Td>
              </tr>
            );
          })}
        </Table>
      </Panel>
    </>
  );
}
