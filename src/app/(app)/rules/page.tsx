import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ChevronDown, Eye, Gauge, Network, Scale, Siren } from "lucide-react";
import { getSession } from "@/core/auth/session";
import { can } from "@/core/auth/permissions";
import { createClient } from "@/lib/supabase/server";
import { buildRuleSet } from "@/ai/rules/engine";
import { VIGILANCE } from "@/ai/vigilance";
import type { Dimension } from "@/ai/types";
import { daysAgoIso } from "@/lib/format";
import { Badge, PageHeader, cn } from "@/components/ui";
import { ActionForm } from "@/components/network/action-form";
import { setVigilance, toggleRule } from "./actions";
import { GatedForm } from "@/components/approval/gated-form";
import { RULE_EXAMPLES } from "./examples";
import { getSimpleMode } from "@/core/simple-mode";

export const metadata: Metadata = { title: "Règles de détection" };

const FAMILIES: { id: Dimension; title: string; text: string; icon: typeof Eye; tone: string }[] = [
  { id: "novelty", title: "Ce qui est nouveau ou inhabituel", text: "Un domaine jamais vu, un IBAN qui change, un expéditeur qui imite un collègue.", icon: Eye, tone: "bg-violet-50 text-violet-700" },
  { id: "pressure", title: "Les techniques de manipulation", text: "Urgence, secret, autorité invoquée : les leviers classiques des fraudeurs.", icon: Siren, tone: "bg-amber-50 text-amber-700" },
  { id: "stakes", title: "Ce qui est en jeu", text: "Le montant, comparé à vos habitudes et aux plafonds de l'équipe.", icon: Scale, tone: "bg-red-50 text-red-700" },
  { id: "reputation", title: "Ce que le réseau sait déjà", text: "Les identifiants déjà signalés par d'autres entreprises ou des sources officielles.", icon: Network, tone: "bg-slate-100 text-slate-700" },
];

const importance = (w: number) => (w >= 40 ? { label: "Signal fort", tone: "red" as const } : w >= 25 ? { label: "Signal moyen", tone: "amber" as const } : { label: "Signal faible", tone: "slate" as const });

/** Règles de détection, expliquées pour un dirigeant ; le détail technique est replié. */
export default async function RulesPage() {
  const session = await getSession();
  const supabase = await createClient();
  const { simple } = await getSimpleMode();
  const org = session.organization.id;
  const manage = can(session.member.role, "rules.manage");
  const since = daysAgoIso(30);

  const [{ data: overrides }, { data: me }, { data: steps }, { data: scores }] = await Promise.all([
    supabase.from("rules").select("code, is_enabled, weight, params").eq("organization_id", org),
    supabase.from("organizations").select("alert_threshold").eq("id", org).single(),
    supabase.from("investigation_steps").select("detail").eq("organization_id", org).gt("weight", 0).gte("created_at", since),
    supabase.from("investigations").select("risk_score").eq("organization_id", org).gte("started_at", since).not("risk_score", "is", null),
  ]);
  const rules = buildRuleSet(overrides ?? []).all();
  const threshold = me?.alert_threshold ?? 40;

  // Combien de fois chaque règle a pesé ce mois-ci
  const hits = new Map<string, number>();
  for (const s of steps ?? []) {
    const code = (s.detail as { rule?: string } | null)?.rule;
    if (code) hits.set(code, (hits.get(code) ?? 0) + 1);
  }
  // Combien d'alertes chaque niveau aurait levées sur les mêmes analyses
  const S = (scores ?? []).map((s) => s.risk_score ?? 0);
  const wouldAlert = (t: number) => S.filter((x) => x >= t).length;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-6 py-6 xl:px-8">
      <Link href="/settings" className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-slate-600 hover:bg-surface-2">
        <ArrowLeft className="h-4 w-4" /> Réglages
      </Link>
      <PageHeader
        title="Règles de détection"
        description="Sentinelle observe chaque mail et chaque paiement, ces règles jugent ce qu'il voit, et l'IA vous explique le résultat en français. Elle ne peut ni baisser une alerte ni décider seule."
      />

      {/* Niveau de vigilance */}
      <section className="rounded-2xl border bg-card p-5">
        <h2 className="mb-1 flex items-center gap-2 font-semibold"><Gauge className="h-4 w-4 text-slate-400" /> Niveau de vigilance</h2>
        <p className="mb-4 text-sm text-slate-500">
          Choisissez à partir de quand Sentinelle vous interrompt. Les chiffres sont calculés sur vos {S.length} analyses des 30 derniers jours.
        </p>
        <ActionForm action={setVigilance} submit="Appliquer ce niveau" className="space-y-4" approval="vigilance.change">
          <div className="grid gap-3 md:grid-cols-3">
            {VIGILANCE.map((v) => (
              <label
                key={v.id}
                className="relative flex cursor-pointer flex-col rounded-2xl p-4 ring-1 ring-slate-200 transition hover:bg-surface-2/60 has-[:checked]:bg-brand-50/60 has-[:checked]:ring-2 has-[:checked]:ring-brand-500"
              >
                <input type="radio" name="level" value={v.id} defaultChecked={v.threshold === threshold} disabled={!manage} className="sr-only" />
                <span className="flex items-center gap-2 font-semibold">
                  {v.label}
                  {"recommended" in v && v.recommended && <Badge tone="blue">Recommandé</Badge>}
                  {v.threshold === threshold && <Badge tone="green">Actuel</Badge>}
                </span>
                <span className="mt-1 flex-1 text-sm text-slate-600">{v.text}</span>
                <span className="mt-3 text-xs text-slate-500">
                  <span className="text-base font-semibold tabular-nums text-slate-900">{wouldAlert(v.threshold)}</span> alerte{wouldAlert(v.threshold) > 1 ? "s" : ""} sur 30 jours · dès {v.threshold}/100
                </span>
              </label>
            ))}
          </div>
          {!manage && <p className="text-xs text-slate-500">Seuls les administrateurs peuvent changer ce niveau.</p>}
        </ActionForm>
      </section>

      {/* Règles par famille : repliées pour une TPE (le niveau de vigilance suffit) */}
      <RulesWrapper simple={simple}>
      <div className="grid gap-6 xl:grid-cols-2">
        {FAMILIES.map((f) => {
          const list = rules.filter((r) => r.dimension === f.id);
          return (
            <section key={f.id} className="rounded-2xl border bg-card p-5">
              <h2 className="flex items-center gap-2 font-semibold">
                <span className={cn("rounded-xl p-2", f.tone)}><f.icon className="h-4 w-4" /></span>
                {f.title}
              </h2>
              <p className="mb-3 mt-1 text-sm text-slate-500">{f.text}</p>
              <ul className="divide-y divide-slate-100">
                {list.map((r) => {
                  const n = hits.get(r.code) ?? 0;
                  const imp = importance(r.weight);
                  return (
                    <li key={r.code} className={cn("flex items-start gap-3 py-3", !r.enabled && "opacity-60")}>
                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-slate-800">
                          {r.name}
                          <Badge tone={imp.tone}>{imp.label}</Badge>
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">{RULE_EXAMPLES[r.code] ?? r.description}</p>
                        <p className="mt-1 text-xs text-slate-400">
                          {n > 0 ? <span className="font-medium text-slate-600">Déclenchée {n} fois ce mois-ci</span> : "Pas déclenchée ce mois-ci"}
                        </p>
                      </div>
                      {manage ? (
                        <GatedForm action={toggleRule} approval={r.enabled ? "rule.disable" : undefined}>
                          <input type="hidden" name="code" value={r.code} />
                          <input type="hidden" name="enabled" value={String(!r.enabled)} />
                          <button
                            role="switch"
                            aria-checked={r.enabled}
                            aria-label={`${r.enabled ? "Désactiver" : "Activer"} : ${r.name}`}
                            className={cn("relative mt-0.5 h-6 w-10 shrink-0 rounded-full transition", r.enabled ? "bg-brand-600" : "bg-slate-300")}
                          >
                            <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", r.enabled ? "left-[18px]" : "left-0.5")} />
                          </button>
                        </GatedForm>
                      ) : (
                        <Badge tone={r.enabled ? "green" : "slate"}>{r.enabled ? "Active" : "Inactive"}</Badge>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>

      </RulesWrapper>

      {/* Détails techniques */}
      <details className="group rounded-2xl border bg-card p-5">
        <summary className="flex cursor-pointer list-none items-center gap-2 font-semibold">
          Détails techniques (audit, DSI) <ChevronDown className="h-4 w-4 transition group-open:rotate-180" />
        </summary>
        <div className="mt-4 space-y-4 text-sm">
          <div className="rounded-2xl bg-surface-2/70 p-4">
            <p className="font-semibold">Formule du risque</p>
            <p className="mt-1 font-mono text-[13px] text-slate-700">score = max( 1 − (1 − 0,6·N)(1 − 0,4·P)(1 − 0,4·E) , Réputation )</p>
            <p className="mt-2 text-slate-500">
              N, P, E = somme des poids des signaux de chaque famille (plafonnée à 100). Une seule famille élevée ne suffit pas : c&apos;est la combinaison qui déclenche une alerte.
              Une liste noire impose un plancher. Seuil actuel : <strong>{threshold}/100</strong>. Calcul déterministe : l&apos;IA ne fait que l&apos;expliquer.
            </p>
          </div>
          <div className="overflow-x-auto">
          <table className="w-full min-w-[34rem] text-left text-xs">
            <thead className="text-slate-500">
              <tr className="border-b border-slate-200"><th className="py-2 font-medium">Code</th><th className="font-medium">Famille</th><th className="text-right font-medium">Poids</th><th className="font-medium pl-4">Paramètres</th><th className="font-medium">État</th></tr>
            </thead>
            <tbody>
              {rules.map((r) => (
                <tr key={r.code} className="border-b border-slate-100">
                  <td className="py-1.5 font-mono">{r.code}</td>
                  <td>{FAMILIES.find((f) => f.id === r.dimension)?.title}</td>
                  <td className="text-right tabular-nums">{r.weight}</td>
                  <td className="pl-4 font-mono text-slate-500">{r.params && Object.keys(r.params).length ? Object.entries(r.params).map(([k, v]) => `${k}=${v}`).join(", ") : "—"}</td>
                  <td>{r.enabled ? "active" : "inactive"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
      </details>
    </div>
  );
}

/** En mode TPE, les règles détaillées sont dans un déroulant ; sinon affichées telles quelles. */
function RulesWrapper({ simple, children }: { simple: boolean; children: React.ReactNode }) {
  if (!simple) return <>{children}</>;
  return (
    <details className="group rounded-2xl border bg-card">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-4 font-semibold">
        <span className="flex-1">
          Voir les règles en détail
          <span className="block text-sm font-normal text-slate-500">Les signaux que Sentinelle observe, leur importance, et leur activation.</span>
        </span>
        <ChevronDown className="h-4 w-4 transition group-open:rotate-180" />
      </summary>
      <div className="border-t border-slate-100 p-5">{children}</div>
    </details>
  );
}
