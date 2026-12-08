import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/core/staff/staff";
import { can } from "@/core/staff/permissions";
import { staffDb, fmtDate, isUuid } from "@/core/staff/db";
import { AUDIENCE_LABELS, QUESTION_TYPE_LABELS, SURVEY_STATUS_LABELS } from "@/core/community/shared";
import { aggregate, allResponses, isLive, orgNamesOf, SURVEY_COLUMNS, type QuestionResult, type Survey } from "@/core/community/surveys";
import { QuestionsSchema } from "@/core/community/shared";
import { PageTitle, Panel, StatStrip, Pill, ButtonLink, MenuLink } from "../../_ui/ui";
import { Dropdown } from "../../_ui/shell";
import { StaffForm } from "../../_ui/staff-form";
import { setSurveyStatus, duplicateSurvey, deleteSurveyDraft } from "../../_actions/community";

export const metadata = { title: "Résultats de la consultation" };

/** Barres horizontales en HTML/CSS : libellé, barre, pourcentage et effectif (lisible sans la couleur). */
function Bars({ rows, caption }: { rows: { option: string; n: number; pct: number }[]; caption: string }) {
  return (
    <table className="w-full border-collapse text-sm">
      <caption className="sr-only">{caption}</caption>
      <thead className="sr-only">
        <tr><th scope="col">Réponse</th><th scope="col">Part</th><th scope="col">Effectif</th></tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.option} className="align-middle">
            <th scope="row" className="w-1/3 py-1.5 pr-3 text-left font-normal text-slate-700">{r.option}</th>
            <td className="py-1.5">
              <div className="flex items-center gap-3">
                <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-100" aria-hidden>
                  <div className="h-full rounded-full bg-[#1a56cf]" style={{ width: `${Math.max(r.pct, r.n ? 1 : 0)}%` }} />
                </div>
                <span className="w-14 text-right font-medium tabular-nums text-[#0d2556]">{r.pct.toLocaleString("fr-FR")} %</span>
              </div>
            </td>
            <td className="w-16 py-1.5 pl-3 text-right tabular-nums text-slate-500">{r.n.toLocaleString("fr-FR")}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Result({ r, index, anonymous }: { r: QuestionResult; index: number; anonymous: boolean }) {
  const q = r.question;
  const desc = `${QUESTION_TYPE_LABELS[q.type]}${q.required ? " · obligatoire" : " · facultative"} · ${r.answered.toLocaleString("fr-FR")} réponse(s)${q.type === "multi" ? " · plusieurs choix possibles : le total peut dépasser 100 %" : ""}`;
  return (
    <Panel title={`${index + 1}. ${q.label}`} id={`q-${q.id}`} description={desc}>
      {r.kind === "options" && (r.answered ? <Bars rows={r.rows} caption={q.label} /> : <p className="text-sm text-slate-400">Pas encore de réponse.</p>)}
      {r.kind === "rating" && (
        r.answered ? (
          <div className="grid gap-4 md:grid-cols-[10rem_1fr]">
            <div className="rounded-xl bg-slate-50 p-4 text-center ring-1 ring-slate-100">
              <p className="text-xs text-slate-500">Moyenne</p>
              <p className="font-heading text-3xl font-bold text-[#0d2556]">{r.average?.toLocaleString("fr-FR") ?? "—"}<span className="text-base font-medium text-slate-500"> / 5</span></p>
            </div>
            <Bars rows={r.rows} caption={`${q.label} : répartition des notes`} />
          </div>
        ) : <p className="text-sm text-slate-400">Pas encore de réponse.</p>
      )}
      {r.kind === "text" && (
        r.texts.length ? (
          <ul className="max-h-[28rem] divide-y divide-slate-100 overflow-y-auto rounded-lg ring-1 ring-slate-100">
            {r.texts.map((t, i) => (
              <li key={i} className="px-4 py-3 text-sm">
                <p className="whitespace-pre-line text-slate-800">{t.text}</p>
                <p className="mt-1 text-xs text-slate-500">{anonymous ? `Réponse anonyme · ${t.at.slice(0, 10).split("-").reverse().join("/")}` : `${t.org ?? "Organisation supprimée"} · ${fmtDate(t.at)}`}</p>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-slate-400">Pas encore de réponse.</p>
      )}
    </Panel>
  );
}

export default async function SurveyResultsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const staff = await requireStaff("surveys.read", `/admin/consultations/${id}`);
  const manage = can(staff.role, "surveys.manage");
  const db = staffDb();
  const { data } = await db.from("surveys").select(SURVEY_COLUMNS).eq("id", id).maybeSingle();
  if (!data) notFound();
  const parsed = QuestionsSchema.safeParse(data.questions);
  const survey = { ...(data as Survey), questions: parsed.success ? parsed.data : [] };
  const responses = await allResponses(id);
  const names = survey.anonymous ? new Map<string, string>() : await orgNamesOf(responses.map((r) => r.organization_id).filter((x): x is string => !!x));
  const results = aggregate(survey.questions, responses, names);
  const live = isLive(survey);
  const orgs = new Set(responses.map((r) => r.organization_id).filter(Boolean)).size;

  return (
    <>
      <p className="mb-2 text-sm"><Link href="/admin/consultations" className="text-[#1a56cf] hover:underline">← Toutes les consultations</Link></p>
      <PageTitle
        title={survey.title}
        description={`Public : ${AUDIENCE_LABELS[survey.audience]}. ${survey.anonymous ? "Réponses anonymes : ni entreprise ni personne enregistrées." : "Réponses nominatives : l'entreprise qui répond est enregistrée."}`}
        actions={
          <>
            {manage && <ButtonLink href={`/admin/consultations/${id}/export`}>Exporter en CSV</ButtonLink>}
            {manage && (
              <Dropdown label="Plus d'actions">
                <MenuLink href={`/admin/consultations/${id}/modifier`} label="Modifier" hint={survey.status === "draft" ? "Titre, public, questions" : "Titre, introduction, clôture"} />
                {survey.status === "open" && live && (
                  <StaffForm action={setSurveyStatus} submit="Fermer la consultation" tone="secondary" className="px-3 pb-2" confirm="Fermer la consultation ? Plus aucune réponse ne sera acceptée.">
                    <input type="hidden" name="id" value={id} />
                    <input type="hidden" name="op" value="close" />
                  </StaffForm>
                )}
                {(survey.status !== "open" || !live) && (
                  <StaffForm action={setSurveyStatus} submit={survey.status === "draft" ? "Ouvrir la consultation" : "Rouvrir"} className="px-3 pb-2" confirm={survey.status === "draft" ? "Ouvrir la consultation ? Le questionnaire sera figé." : undefined}>
                    <input type="hidden" name="id" value={id} />
                    <input type="hidden" name="op" value="open" />
                  </StaffForm>
                )}
                <StaffForm action={duplicateSurvey} submit="Dupliquer en brouillon" tone="secondary" className="px-3 pb-2">
                  <input type="hidden" name="id" value={id} />
                </StaffForm>
                {survey.status === "draft" && (
                  <StaffForm action={deleteSurveyDraft} submit="Supprimer le brouillon" tone="danger" className="px-3 pb-2" confirm="Supprimer définitivement ce brouillon ?">
                    <input type="hidden" name="id" value={id} />
                  </StaffForm>
                )}
              </Dropdown>
            )}
          </>
        }
        help={survey.description ? <><span className="font-medium text-slate-700">Introduction montrée aux répondants : </span>{survey.description}</> : undefined}
      />

      <StatStrip
        items={[
          { label: "État", value: <Pill tone={live ? "green" : survey.status === "draft" ? "slate" : "blue"}>{survey.status === "open" && !live ? "Échue" : SURVEY_STATUS_LABELS[survey.status]}</Pill> },
          { label: "Réponses", value: responses.length.toLocaleString("fr-FR"), hint: survey.anonymous ? "une par personne au plus" : `${orgs} organisation(s)` },
          { label: "Ouverture", value: <span className="text-base">{fmtDate(survey.opens_at)}</span> },
          { label: "Clôture", value: <span className="text-base">{fmtDate(survey.closes_at)}</span>, hint: survey.closes_at ? undefined : "aucune date prévue" },
        ]}
      />

      {survey.status === "draft" && (
        <p role="note" className="mb-6 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600 ring-1 ring-slate-100">
          Brouillon : personne ne voit encore cette consultation. Les résultats s&apos;afficheront ici dès l&apos;ouverture.
        </p>
      )}
      {!survey.questions.length && <p className="text-sm text-slate-500">Aucune question valide dans cette consultation.</p>}
      {results.map((r, i) => <Result key={r.question.id} r={r} index={i} anonymous={survey.anonymous} />)}
      {manage && responses.length > 0 && (
        <p className="text-xs text-slate-500">L&apos;export CSV est inscrit au journal de l&apos;équipe (qui, quand, combien de lignes).</p>
      )}
    </>
  );
}
