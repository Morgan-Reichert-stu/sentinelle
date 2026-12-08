import { logStaff, staffOrError } from "@/core/staff/staff";
import { staffDb, isUuid } from "@/core/staff/db";
import { QuestionsSchema } from "@/core/community/shared";
import { allResponses, orgNamesOf, responsesCsv, SURVEY_COLUMNS, type Survey } from "@/core/community/surveys";

export const dynamic = "force-dynamic";

/** Export CSV des réponses d'une consultation (une ligne par réponse). Droit « surveys.manage », journalisé. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await staffOrError("surveys.manage");
  if ("error" in g) return new Response("Introuvable", { status: 404 });
  const { id } = await params;
  if (!isUuid(id)) return new Response("Introuvable", { status: 404 });
  const { data } = await staffDb().from("surveys").select(SURVEY_COLUMNS).eq("id", id).maybeSingle();
  if (!data) return new Response("Introuvable", { status: 404 });
  const parsed = QuestionsSchema.safeParse(data.questions);
  const survey = { ...(data as Survey), questions: parsed.success ? parsed.data : [] };
  let rows;
  try {
    rows = await allResponses(id);
  } catch {
    return new Response("Lecture impossible", { status: 500 });
  }
  const names = survey.anonymous ? new Map<string, string>() : await orgNamesOf(rows.map((r) => r.organization_id).filter((x): x is string => !!x));
  await logStaff("survey.exported", { type: "survey", id }, { rows: rows.length, anonymous: survey.anonymous }, g.staff.userId);
  return new Response(responsesCsv(survey, rows, names), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="sentinelle-consultation-${id.slice(0, 8)}-${new Date().toISOString().slice(0, 10)}.csv"`,
      "cache-control": "no-store",
    },
  });
}
