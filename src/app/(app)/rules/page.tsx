import type { Metadata } from "next";
import { getSession } from "@/core/auth/session";
import { createClient } from "@/lib/supabase/server";
import { buildRuleSet } from "@/ai/rules/engine";
import type { Dimension } from "@/ai/types";
import { Badge, cn } from "@/components/ui";

export const metadata: Metadata = { title: "Règles" };

const DIMENSIONS: { id: Dimension; title: string; text: string; color: string }[] = [
  { id: "novelty", title: "Nouveauté", text: "Qu'est-ce qui est nouveau ou différent de d'habitude ?", color: "bg-violet-500" },
  { id: "pressure", title: "Pression", text: "Urgence, secret, contexte anormal : les leviers de manipulation.", color: "bg-amber-500" },
  { id: "stakes", title: "Enjeu", text: "Combien est en jeu, comparé à vos habitudes ?", color: "bg-red-500" },
  { id: "reputation", title: "Réputation", text: "Ce que les autres entreprises ont déjà signalé.", color: "bg-slate-700" },
];

/** Règles de scoring, lisibles par un non-technicien. */
export default async function RulesPage() {
  const session = await getSession();
  const supabase = await createClient();
  const { data: overrides } = await supabase.from("rules").select("code, is_enabled, weight, params").eq("organization_id", session.organization.id);
  const rules = buildRuleSet(overrides ?? []).all();

  return (
    <div className="px-6 py-6 xl:px-8">
      <h1 className="text-[22px] font-normal">Règles</h1>
      <p className="mt-1 max-w-3xl text-sm text-slate-500">
        Les outils de Sentinelle <strong>observent</strong> des faits, ces règles les <strong>jugent</strong>, et l&apos;IA les <strong>explique</strong>. Le score est calculé de façon déterministe : l&apos;IA ne peut ni le baisser ni décider seule.
      </p>

      <div className="mt-5 rounded-2xl bg-surface-2/70 p-5 text-sm">
        <p className="font-semibold">Formule du risque</p>
        <p className="mt-1 font-mono text-[13px] text-slate-700">score = max( 1 − (1 − 0,6·N)(1 − 0,4·P)(1 − 0,4·E) , Réputation )</p>
        <p className="mt-2 text-slate-500">
          Une seule dimension élevée ne suffit pas : c&apos;est la <strong>combinaison</strong> (nouveau + urgent + gros montant) qui déclenche une alerte, à partir de 40/100. Une liste noire impose un plancher.
        </p>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        {DIMENSIONS.map((d) => (
          <section key={d.id} className="rounded-2xl border border-slate-200 p-5">
            <h2 className="flex items-center gap-2 font-semibold"><span className={cn("h-2.5 w-2.5 rounded-full", d.color)} />{d.title}</h2>
            <p className="mb-3 text-sm text-slate-500">{d.text}</p>
            <ul className="divide-y divide-slate-100">
              {rules.filter((r) => r.dimension === d.id).map((r) => (
                <li key={r.code} className="flex items-start gap-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-slate-800">{r.name}</p>
                    <p className="text-xs text-slate-500">
                      {r.description}
                      {r.params && Object.keys(r.params).length > 0 && (
                        <span className="ml-1 text-slate-400">({Object.entries(r.params).map(([k, v]) => `${k} = ${v}`).join(", ")})</span>
                      )}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-100">
                      <div className={cn("h-full rounded-full", d.color)} style={{ width: `${r.weight}%` }} />
                    </div>
                    <span className="w-6 text-right text-xs tabular-nums text-slate-500">{r.weight}</span>
                    <Badge tone={r.enabled ? "green" : "slate"}>{r.enabled ? "Active" : "Inactive"}</Badge>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
