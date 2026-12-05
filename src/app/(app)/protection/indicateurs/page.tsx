import type { Metadata } from "next";
import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, BarChart3, Clock, Database, Scale, ShieldCheck, Wallet } from "lucide-react";
import { getSession } from "@/core/auth/session";
import { threatKpis } from "@/core/protection/kpi";
import { CATEGORY_LABEL, KIND_LABEL, type ThreatKind } from "@/core/protection/threats";
import { eurRound } from "@/lib/format";
import { Section, cn } from "@/components/ui";
import { BarList } from "@/components/charts/bar-list";
import { ColumnChart } from "@/components/charts/column-chart";

export const metadata: Metadata = { title: "Indicateurs" };

const PERIODS = [7, 30, 90];
const hours = (h: number | null) => (h == null ? "—" : h < 1 ? `${Math.round(h * 60)} min` : h < 48 ? `${Math.round(h)} h` : `${Math.round(h / 24)} j`);

/** Indicateurs réels : base de menaces partagée + protection de l'entreprise. */
export default async function KpiPage({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const p = Number((await searchParams).p);
  const period = PERIODS.includes(p) ? p : 30;
  const session = await getSession();
  const k = await threatKpis(session.organization.id, period);
  const delta = k.threats.previous ? Math.round(((k.threats.recent - k.threats.previous) / k.threats.previous) * 100) : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Calculés en temps réel à partir des données de Sentinelle. Aucune valeur sensible n&apos;est exposée : uniquement des totaux.</p>
        <nav className="inline-flex rounded-full bg-surface-2 p-1" aria-label="Période">
          {PERIODS.map((x) => (
            <Link key={x} href={`/protection/indicateurs?p=${x}`} className={cn("rounded-full px-4 py-1.5 text-sm font-medium", x === period ? "bg-white shadow-soft" : "text-muted-foreground")}>
              {x} jours
            </Link>
          ))}
        </nav>
      </div>

      {/* KPI : base de menaces */}
      <section>
        <h2 className="mb-3 flex items-center gap-2 text-[15px] font-semibold"><Database className="size-4 text-muted-foreground" /> Base de menaces partagée</h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Tile label="Fraudes confirmées" value={String(k.threats.confirmed)} hint="2 entreprises ou une source officielle" />
          <Tile label="Signalements en attente" value={String(k.threats.reported)} hint="1 signalement, à confirmer" />
          <Tile
            label={`Nouvelles menaces (${period} j)`}
            value={String(k.threats.recent)}
            hint={delta == null ? "Pas de période précédente" : `${delta >= 0 ? "+" : ""}${delta} % vs période précédente`}
            trend={delta == null ? undefined : delta >= 0 ? "up" : "down"}
          />
          <Tile label="Délai de confirmation" value={hours(k.threats.medianConfirmHours)} hint="Médiane, du 1er signalement à la confirmation" />
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Section title={`Nouvelles menaces par jour (${period} jours)`} icon={<BarChart3 />}>
          <ColumnChart data={k.threats.perDay} label={`Nouvelles menaces par jour sur ${period} jours`} />
        </Section>
        <Section title="Par type de fraude" icon={<Scale />}>
          <BarList label="Menaces par catégorie" items={k.threats.byCategory.map((c) => ({ name: CATEGORY_LABEL[c.category] ?? "Autre", value: c.count }))} />
          <p className="mb-2 mt-5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Par type d&apos;identifiant</p>
          <BarList label="Menaces par type d'identifiant" color="#0d9488" items={k.threats.byKind.map((c) => ({ name: KIND_LABEL[c.kind as ThreatKind] ?? c.kind, value: c.count }))} />
        </Section>
      </div>

      {/* KPI : protection de l'entreprise */}
      <section>
        <h2 className="mb-3 flex items-center gap-2 text-[15px] font-semibold"><ShieldCheck className="size-4 text-muted-foreground" /> Protection de {session.organization.name}</h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <Tile label="Virements interceptés" value={eurRound(k.company.protectedAmount)} hint="Avant leur envoi" icon={<Wallet className="size-4" />} />
          <Tile label={`Tentatives détectées (${period} j)`} value={String(k.company.alertsRecent)} hint={`${k.company.alertsTotal} au total`} />
          <Tile label="Taux de fausses alertes" value={k.company.falseAlertRate == null ? "—" : `${Math.round(k.company.falseAlertRate * 100)} %`} hint="Alertes jugées légitimes / traitées" />
          <Tile label="Délai de traitement" value={hours(k.company.medianHandleHours)} hint="Médiane, de l'alerte au verdict" icon={<Clock className="size-4" />} />
          <Tile label="Fournisseurs certifiés" value={`${Math.round(k.company.coverage * 100)} %`} hint="Reliés au Réseau Sentinelle" />
        </div>
      </section>

      <p className="text-xs text-muted-foreground">
        Contestations : {k.disputes.total} au total · {k.disputes.open} en cours · {k.disputes.accepted} acceptée(s). En démo, l&apos;historique de la base provient de données fictives.
      </p>
    </div>
  );
}

function Tile({ label, value, hint, trend, icon }: { label: string; value: string; hint: string; trend?: "up" | "down"; icon?: React.ReactNode }) {
  return (
    <div className="rounded-2xl border bg-card p-5">
      <p className="flex items-center gap-1.5 text-sm text-muted-foreground">{icon}{label}</p>
      <p className="mt-2 flex items-baseline gap-2 text-3xl font-semibold tabular-nums">
        {value}
        {trend && (trend === "up" ? <ArrowUpRight className="size-5 text-amber-600" aria-label="en hausse" /> : <ArrowDownRight className="size-5 text-emerald-600" aria-label="en baisse" />)}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}
