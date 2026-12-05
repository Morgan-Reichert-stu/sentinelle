import { Phone, Sparkles } from "lucide-react";
import { resolveAlert } from "@/app/(app)/alerts/actions";
import { cn } from "@/components/ui";
import { DimensionBars, LEVEL_META, StepList, type Level } from "./risk";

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
  callback: { full_name: string; phone: string | null } | null;
};

/** Encadré "Analyse Sentinelle" affiché au-dessus d'un mail ou d'un virement. */
export function InvestigationPanel({ inv, returnTo, compact = false, children }: { inv: InvestigationView; returnTo: string; compact?: boolean; children?: React.ReactNode }) {
  const level = (inv.risk_level ?? "none") as Level;
  const meta = LEVEL_META[level];
  const Icon = meta.icon;
  const open = inv.alert?.status === "open";
  const resolved = inv.alert && !open;

  if (level === "none" || level === "low") {
    return (
      <div className={cn("flex items-center gap-3 rounded-2xl border px-4 py-3 text-sm", meta.banner)}>
        <Icon className="h-5 w-5 shrink-0" />
        <p className="flex-1"><span className="font-semibold">Analysé par Sentinelle — </span>{inv.summary}</p>
      </div>
    );
  }

  return (
    <div className={cn("rounded-2xl border p-5", meta.banner)}>
      <div className="flex items-start gap-3">
        <div className="rounded-xl bg-white/70 p-2"><Icon className="h-5 w-5" /></div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold">{meta.label} · {inv.risk_score}/100</p>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/70 px-2 py-0.5 text-[11px] font-medium">
              <Sparkles className="h-3 w-3" /> Analyse Sentinelle
            </span>
            {resolved && (
              <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold">
                {inv.alert!.status === "fraud" ? "Signalé comme fraude" : "Marqué légitime"}
              </span>
            )}
          </div>
          <p className="mt-1 text-sm leading-relaxed">{inv.summary}</p>
          <p className="mt-2 text-sm font-semibold">👉 {inv.recommendation}</p>
        </div>
      </div>

      <div className={cn("mt-4 grid gap-5 rounded-xl bg-white/70 p-4 text-slate-800", !compact && "2xl:grid-cols-[1fr_220px]")}>
        <StepList steps={inv.steps} />
        <DimensionBars novelty={inv.novelty ?? 0} pressure={inv.pressure ?? 0} stakes={inv.stakes ?? 0} />
      </div>

      {children}

      {open && (
        <div className="mt-4 flex flex-wrap gap-2">
          {inv.callback?.phone && (
            <a href={`tel:${inv.callback.phone.replace(/\s/g, "")}`} className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700">
              <Phone className="h-4 w-4" /> Rappeler {inv.callback.full_name} · {inv.callback.phone}
            </a>
          )}
          <form action={resolveAlert}>
            <input type="hidden" name="alertId" value={inv.alert!.id} />
            <input type="hidden" name="verdict" value="fraud" />
            <input type="hidden" name="returnTo" value={returnTo} />
            <button className="rounded-full bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700">C&apos;est une fraude</button>
          </form>
          <form action={resolveAlert}>
            <input type="hidden" name="alertId" value={inv.alert!.id} />
            <input type="hidden" name="verdict" value="legit" />
            <input type="hidden" name="returnTo" value={returnTo} />
            <button className="rounded-full bg-white px-4 py-2 text-sm font-medium text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50">C&apos;est légitime</button>
          </form>
        </div>
      )}
    </div>
  );
}
