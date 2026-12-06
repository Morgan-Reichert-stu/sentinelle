import { createClient } from "@/lib/supabase/server";
import { smartTime } from "@/lib/format";
import { decideSuggestion } from "./actions";
import { TrainButton } from "./train-button";

/**
 * L'agent entraîné sur les décisions de l'entreprise : il ne tourne qu'à la demande
 * et ne fait que PROPOSER. Chaque proposition s'accepte ou se refuse ici.
 */
export async function AgentTraining({ organizationId, manage }: { organizationId: string; manage: boolean }) {
  const supabase = await createClient();
  const [{ data: last }, { data: proposals }] = await Promise.all([
    supabase.from("agent_trainings").select("created_at, engine, positives, negatives, summary").eq("organization_id", organizationId).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("rule_suggestions").select("id, kind, title, rationale, current_value, suggested_value").eq("organization_id", organizationId).eq("status", "proposed").order("created_at"),
  ]);
  const list = proposals ?? [];
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">L&apos;agent apprend de vos décisions</h2>
          <p className="mt-0.5 max-w-2xl text-sm text-slate-500">
            À la demande, il relit vos alertes confirmées, jugées légitimes ou écartées, et propose d&apos;ajuster les règles. Il ne tourne pas en continu et n&apos;applique rien seul.
          </p>
        </div>
        {manage && <TrainButton />}
      </div>

      {last ? (
        <p className="mt-4 text-sm text-slate-700">
          <span className="text-slate-500">Dernier entraînement {smartTime(last.created_at)} :</span> {last.summary}
        </p>
      ) : (
        <p className="mt-4 text-sm text-slate-500">Jamais entraîné pour l&apos;instant.</p>
      )}

      {list.length > 0 && (
        <ul className="mt-4 divide-y divide-slate-200 border-y border-slate-200">
          {list.map((s) => (
            <li key={s.id} className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-start">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-900">
                  {s.title}
                  {s.kind !== "idea" && s.current_value != null && (
                    <span className="ml-2 font-normal tabular-nums text-slate-500">
                      {s.kind === "disable" ? "en pause" : `${s.current_value} → ${s.suggested_value}`}
                    </span>
                  )}
                  {s.kind === "idea" && <span className="ml-2 text-xs font-medium text-slate-500">idée de règle</span>}
                </p>
                <p className="mt-0.5 text-sm text-slate-600">{s.rationale}</p>
              </div>
              {manage && (
                <form action={decideSuggestion} className="flex shrink-0 gap-2">
                  <input type="hidden" name="id" value={s.id} />
                  {s.kind !== "idea" && (
                    <button name="decision" value="accept" className="rounded-md bg-brand-600 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-brand-700">
                      Appliquer
                    </button>
                  )}
                  <button name="decision" value="dismiss" className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50">
                    {s.kind === "idea" ? "Noter" : "Refuser"}
                  </button>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
