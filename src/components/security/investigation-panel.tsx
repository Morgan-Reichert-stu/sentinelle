import { ChevronDown, Phone, Sparkles } from "lucide-react";
import { resolveAlert } from "@/app/(app)/alerts/actions";
import { cn } from "@/components/ui";
import { DimensionBars, LEVEL_META, StepList, type Level } from "./risk";
import { ScoreRing } from "./score-ring";
import type { SimCheck } from "@/core/lookups/sim-swap";

export type InvestigationView = {
  id: string;
  risk_level: string | null;
  risk_score: number | null;
  novelty: number | null;
  pressure: number | null;
  stakes: number | null;
  summary: string | null;
  recommendation: string | null;
  steps: { id: number; label: string; outcome: string }[];
  alert: { id: string; status: string } | null;
  callback: { full_name: string; phone: string | null; sim?: SimCheck | null } | null;
};

/**
 * ANALYSE SENTINELLE — même structure partout (complément mail, extension, console) :
 *   1. le verdict, en une phrase ;
 *   2. ce qu'il faut faire ;
 *   3. UNE action principale : « Vérifier » (auprès du partenaire, sinon par téléphone) ;
 *   4. en secondaire, trancher soi-même (fraude / légitime) ;
 *   5. le détail des vérifications, replié.
 * `children` reçoit le bloc de vérification réseau (PartnerVerification).
 */
export function InvestigationPanel({
  inv,
  returnTo,
  compact = false,
  children,
}: {
  inv: InvestigationView;
  returnTo: string;
  compact?: boolean;
  children?: React.ReactNode;
}) {
  const level = (inv.risk_level ?? "none") as Level;
  const meta = LEVEL_META[level];
  const Icon = meta.icon;
  const open = inv.alert?.status === "open";
  const resolved = inv.alert && !open;
  const risky = inv.steps.filter((s) => s.outcome === "fail" || s.outcome === "warn").length;
  const ok = inv.steps.filter((s) => s.outcome === "pass").length;

  // Situation normale : une ligne rassurante, rien de plus.
  if (level === "none" || level === "low") {
    return (
      <div className={cn("flex items-start gap-3 rounded-2xl border px-4 py-3 text-sm", meta.banner)}>
        <Icon className="mt-0.5 h-5 w-5 shrink-0" />
        <p className="flex-1"><span className="font-semibold">Vérifié par Sentinelle. </span>{inv.summary}</p>
      </div>
    );
  }

  return (
    <div className={cn("overflow-hidden rounded-2xl border", meta.banner)}>
      {/* 1. Verdict */}
      <div className="flex items-start gap-3 p-4">
        <ScoreRing score={inv.risk_score ?? 0} color={level === "critical" ? "#dc2626" : level === "high" ? "#ea580c" : "#d97706"} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Icon className="size-4" />
            <p className="font-semibold">{meta.label}</p>
            {resolved && (
              <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold">
                {inv.alert!.status === "fraud" ? "Fraude confirmée" : inv.alert!.status === "legit" ? "Marquée légitime" : "Ignorée"}
              </span>
            )}
          </div>
          <p className="mt-1 text-sm leading-relaxed">{inv.summary}</p>
        </div>
      </div>

      <div className="space-y-3 bg-white p-4 text-slate-800">
        {/* 2. Ce qu'il faut faire */}
        {open && inv.recommendation && (
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Ce qu&apos;il faut faire</p>
            <p className="mt-0.5 text-sm font-medium">{inv.recommendation}</p>
          </div>
        )}

        {/* 3. Vérifier (réseau) + résultat de la vérification */}
        {children}

        {/* 3 bis. Vérifier par téléphone, au numéro DÉJÀ connu */}
        {open && inv.callback?.phone && (
          <a
            href={`tel:${inv.callback.phone.replace(/\s/g, "")}`}
            className="flex items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-slate-700 ring-1 ring-slate-300 transition hover:bg-slate-50"
          >
            <Phone className="h-4 w-4" /> Appeler {inv.callback.full_name} · {inv.callback.phone}
          </a>
        )}
        {open && inv.callback?.sim && inv.callback.sim.kind !== "unavailable" && (
          <p className={cn("-mt-1 text-center text-xs", inv.callback.sim.kind === "recent_swap" ? "rounded-xl bg-red-50 px-3 py-2 font-medium text-red-800" : "text-slate-500")}>
            {inv.callback.sim.kind === "recent_swap"
              ? `⚠ Carte SIM changée il y a ${inv.callback.sim.days} jour${inv.callback.sim.days > 1 ? "s" : ""} : ce numéro a peut-être été détourné. Joignez ${inv.callback.full_name} autrement.`
              : inv.callback.sim.kind === "landline"
                ? "Ligne fixe : pas de carte SIM à détourner."
                : "Carte SIM inchangée récemment (contrôle opérateur simulé en démo)."}
          </p>
        )}

        {/* 4. Trancher soi-même */}
        {open && inv.alert && (
          <div className="flex flex-col gap-2 border-t border-slate-100 pt-3 sm:flex-row sm:items-center">
            <span className="text-xs text-slate-500 sm:mr-auto">Déjà vérifié ?</span>
            <div className="grid grid-cols-2 gap-2 sm:flex">
              <form action={resolveAlert}>
                <input type="hidden" name="alertId" value={inv.alert.id} />
                <input type="hidden" name="verdict" value="fraud" />
                <input type="hidden" name="returnTo" value={returnTo} />
                <button className="w-full whitespace-nowrap rounded-full px-3 py-2.5 text-sm font-semibold text-red-700 ring-1 ring-red-200 hover:bg-red-50 sm:py-1.5 sm:text-xs">C&apos;est une fraude</button>
              </form>
              <form action={resolveAlert}>
                <input type="hidden" name="alertId" value={inv.alert.id} />
                <input type="hidden" name="verdict" value="legit" />
                <input type="hidden" name="returnTo" value={returnTo} />
                <button className="w-full whitespace-nowrap rounded-full px-3 py-2.5 text-sm font-semibold text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50 sm:py-1.5 sm:text-xs">C&apos;est légitime</button>
              </form>
            </div>
          </div>
        )}

        {/* 5. Détail, replié */}
        <details className="group rounded-xl bg-slate-50 open:bg-slate-50">
          <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2.5 text-xs font-medium text-slate-600">
            <Sparkles className="h-3.5 w-3.5 text-brand-600" />
            <span className="flex-1">
              Voir les {inv.steps.length} vérifications · <span className="text-red-600">{risky} point{risky > 1 ? "s" : ""} d&apos;alerte</span> · {ok} conforme{ok > 1 ? "s" : ""}
            </span>
            <ChevronDown className="h-4 w-4 transition group-open:rotate-180" />
          </summary>
          <div className={cn("grid gap-4 px-3 pb-3", !compact && "2xl:grid-cols-[1fr_220px]")}>
            <StepList steps={inv.steps} />
            <DimensionBars novelty={inv.novelty ?? 0} pressure={inv.pressure ?? 0} stakes={inv.stakes ?? 0} />
          </div>
        </details>
      </div>
    </div>
  );
}
