import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { getSession } from "@/core/auth/session";
import { createClient } from "@/lib/supabase/server";
import { dateTime } from "@/lib/format";
import { Badge, cn } from "@/components/ui";
import { LEVEL_META, type Level } from "@/components/security/risk";

export const metadata: Metadata = { title: "Alertes" };

const STATUS = {
  open: { label: "À traiter", tone: "amber" },
  fraud: { label: "Fraude confirmée", tone: "red" },
  legit: { label: "Légitime", tone: "green" },
  dismissed: { label: "Ignorée", tone: "slate" },
} as const;

export default async function AlertsPage() {
  const session = await getSession();
  const supabase = await createClient();
  const { data } = await supabase
    .from("alerts")
    .select("id, level, title, status, entity_type, entity_id, created_at, investigations(summary, recommendation, risk_score)")
    .eq("organization_id", session.organization.id)
    .order("created_at", { ascending: false });
  const alerts = data ?? [];
  const href = (a: (typeof alerts)[number]) => `/alerts/${a.id}`;

  return (
    <div className="px-6 py-6 xl:px-8">
      <h1 className="text-[22px] font-normal">Alertes</h1>
      <p className="mb-6 text-sm text-slate-500">Sentinelle n&apos;alerte que lorsque plusieurs signaux se combinent. Vous gardez toujours la main.</p>
      {alerts.length ? (
        <ul className="space-y-3">
          {alerts.map((a) => {
            const m = LEVEL_META[a.level as Level];
            const Icon = m.icon;
            const st = STATUS[a.status as keyof typeof STATUS];
            return (
              <li key={a.id}>
                <Link href={href(a)} className={cn("flex items-start gap-4 rounded-2xl border p-5 transition hover:shadow-soft", a.status === "open" ? m.banner : "border-slate-200")}>
                  <span className="rounded-xl bg-white/80 p-2.5"><Icon className="h-5 w-5" /></span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold">{a.title}</p>
                      <Badge tone={st.tone}>{st.label}</Badge>
                    </div>
                    <p className="mt-1 text-sm opacity-90">{a.investigations?.summary}</p>
                    <p className="mt-2 text-sm font-medium">👉 {a.investigations?.recommendation}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-2xl font-semibold tabular-nums">{a.investigations?.risk_score}</p>
                    <p className="text-xs opacity-70">{dateTime(a.created_at)}</p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="flex items-center gap-2 rounded-2xl bg-emerald-50 px-5 py-8 text-emerald-800">
          <ShieldCheck className="h-5 w-5" /> Aucune alerte. Sentinelle veille en arrière-plan.
        </p>
      )}
    </div>
  );
}
