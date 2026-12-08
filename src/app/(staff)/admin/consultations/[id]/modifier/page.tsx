import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/core/staff/staff";
import { staffDb, isUuid, nowMs } from "@/core/staff/db";
import { QuestionsSchema } from "@/core/community/shared";
import { SURVEY_COLUMNS, type Survey } from "@/core/community/surveys";
import { PageTitle, Panel } from "../../../_ui/ui";
import { SurveyEditor } from "../../../_ui/community-survey-editor";

export const metadata = { title: "Modifier la consultation" };

/** ISO → valeur d'un champ datetime-local à l'heure de Paris (« 2026-12-24T18:00 »). */
function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(new Date(iso))
      .map((x) => [x.type, x.value]),
  );
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

export default async function EditSurveyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  await requireStaff("surveys.manage", `/admin/consultations/${id}/modifier`);
  const { data } = await staffDb().from("surveys").select(SURVEY_COLUMNS).eq("id", id).maybeSingle();
  if (!data) notFound();
  const s = data as Survey;
  const parsed = QuestionsSchema.safeParse(s.questions);
  const closesFuture = s.closes_at && new Date(s.closes_at).getTime() > nowMs() ? s.closes_at : null;

  return (
    <>
      <p className="mb-2 text-sm"><Link href={`/admin/consultations/${id}`} className="text-[#1a56cf] hover:underline">← Résultats de la consultation</Link></p>
      <PageTitle title="Modifier la consultation" description={s.status === "draft" ? "Brouillon : tout est modifiable. Ouvrez la consultation depuis la liste quand elle est prête." : "Consultation déjà lancée : seuls le titre, l'introduction et la date de clôture sont modifiables."} />
      <Panel title="Questionnaire" id="editor">
        <SurveyEditor
          initial={{
            id,
            isNew: false,
            title: s.title,
            description: s.description ?? "",
            audience: s.audience,
            anonymous: s.anonymous,
            closesAt: toLocalInput(closesFuture),
            questions: parsed.success ? parsed.data : [],
            locked: s.status !== "draft",
          }}
        />
      </Panel>
    </>
  );
}
