import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { AlertTriangle, ArrowDownRight, ArrowUpRight, Bell, Lightbulb, Lock, Minus, ShieldAlert, Euro } from "lucide-react";
import { monthlyEdition } from "@/core/newsletter/newsletter";
import { env } from "@/lib/env";
import { eurRound } from "@/lib/format";
import { Logo } from "@/components/logo";
import { SubscribeForm } from "@/components/newsletter/subscribe-form";
import { cn } from "@/components/ui";

export const metadata: Metadata = {
  title: "Le mois de la fraude",
  description: "Chaque mois, les attaques les plus fréquentes observées sur le réseau Sentinelle et les bons réflexes pour les éviter.",
};

/**
 * VERSION WEB DE LA LETTRE MENSUELLE (publique, sans connexion).
 * Uniquement des chiffres agrégés sur tout le réseau : aucun nom, mail ni IBAN.
 */
export default async function NewsletterPage() {
  await connection(); // chiffres calculés à chaque visite, jamais figés au build
  const e = await monthlyEdition(0);
  const max = Math.max(1, ...e.attacks.map((a) => a.count));
  const change = e.previousTotalAlerts > 0 ? Math.round(((e.totalAlerts - e.previousTotalAlerts) / e.previousTotalAlerts) * 100) : null;

  return (
    <div className="min-h-screen bg-surface-2/60">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <Link href="/newsletter" aria-label="Sentinelle"><Logo /></Link>
          <span className="flex items-center gap-1.5 text-xs text-slate-500"><Lock className="h-3.5 w-3.5" /> Lettre mensuelle</span>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-5 px-4 py-8 sm:px-6">
        {/* En-tête du numéro */}
        <section className="rounded-2xl bg-brand-600 p-6 text-white sm:p-8">
          <p className="text-sm font-medium text-brand-100">Sentinelle · Lettre mensuelle</p>
          <h1 className="mt-1 text-2xl font-bold sm:text-3xl">Le mois de la fraude — {e.monthLabel}</h1>
          <p className="mt-3 max-w-xl text-sm text-brand-50 sm:text-base">
            Les attaques les plus fréquentes observées ce mois-ci sur le réseau Sentinelle, et les bons réflexes pour ne pas tomber dans le piège.
          </p>
          <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs">
            {env.DEMO_MODE ? "Données du réseau Sentinelle (démo)" : "Données du réseau Sentinelle"} · mois en cours
          </p>
        </section>

        {/* Chiffres clés */}
        <section aria-label="Chiffres clés" className="grid gap-3 sm:grid-cols-3">
          <KeyFigure
            icon={<Bell className="h-5 w-5" />}
            value={String(e.totalAlerts)}
            label={e.totalAlerts > 1 ? "situations suspectes signalées" : "situation suspecte signalée"}
            hint={change === null ? "Premier mois de référence" : `${change > 0 ? "+" : ""}${change} % par rapport au mois dernier`}
          />
          <KeyFigure
            icon={<ShieldAlert className="h-5 w-5" />}
            value={String(e.newConfirmedThreats)}
            label={e.newConfirmedThreats > 1 ? "nouvelles menaces confirmées" : "nouvelle menace confirmée"}
            hint="Confirmées par plusieurs entreprises"
          />
          <KeyFigure
            icon={<Euro className="h-5 w-5" />}
            value={eurRound(e.fraudAmount)}
            label="en jeu dans les fraudes avérées"
            hint={e.fraudCount ? `${e.fraudCount} fraude${e.fraudCount > 1 ? "s" : ""} confirmée${e.fraudCount > 1 ? "s" : ""}` : "Aucune fraude confirmée pour l'instant"}
          />
        </section>

        {/* Attaques du mois */}
        <section className="rounded-2xl border bg-white p-5 sm:p-6">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900"><AlertTriangle className="h-5 w-5 text-brand-600" /> Les attaques du mois</h2>
          <p className="mt-1 text-sm text-slate-500">Nombre de cas repérés, et l&apos;évolution par rapport au mois précédent.</p>
          <ol className="mt-5 space-y-4">
            {e.attacks.map((a, i) => (
              <li key={a.type}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className={cn("font-medium", a.count ? "text-slate-900" : "text-slate-400")}>
                    {a.count > 0 && <span className="mr-1.5 text-slate-400">{i + 1}.</span>}
                    {a.label}
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    <Trend pct={a.changePct} count={a.count} previous={a.previous} />
                    <span className={cn("w-8 text-right font-semibold tabular-nums", a.count ? "text-slate-900" : "text-slate-400")}>{a.count}</span>
                  </span>
                </div>
                <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-slate-100" aria-hidden>
                  {a.count > 0 && <div className="h-full rounded-full bg-brand-600" style={{ width: `${Math.max(4, (a.count / max) * 100)}%` }} />}
                </div>
                {a.count === 0 && <p className="mt-1 text-xs text-slate-400">Aucun cas repéré ce mois-ci : restez vigilants quand même.</p>}
              </li>
            ))}
          </ol>
        </section>

        {/* Conseils */}
        <section className="rounded-2xl border bg-white p-5 sm:p-6">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900"><Lightbulb className="h-5 w-5 text-brand-600" /> Les bons réflexes</h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {e.tips.map((t) => (
              <li key={t.title} className="rounded-2xl bg-brand-50 p-4">
                <p className="font-semibold text-brand-800">{t.title}</p>
                <p className="mt-1 text-sm text-slate-700">{t.text}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* Inscription */}
        <section id="abonnement" className="rounded-2xl border bg-white p-5 sm:p-6">
          <h2 className="text-lg font-semibold text-slate-900">Recevez le prochain numéro</h2>
          <p className="mt-1 mb-4 text-sm text-slate-600">Le 1er de chaque mois : les chiffres du réseau et 3 à 5 conseils concrets. Ouvert à tous, gratuit.</p>
          <SubscribeForm />
        </section>

        <p className="px-1 text-xs text-slate-500">
          Chiffres agrégés sur l&apos;ensemble des entreprises du réseau Sentinelle. Aucune entreprise, adresse, IBAN ni domaine n&apos;est jamais cité.
        </p>
      </main>
    </div>
  );
}

function KeyFigure({ icon, value, label, hint }: { icon: React.ReactNode; value: string; label: string; hint: string }) {
  return (
    <div className="rounded-2xl border bg-white p-5">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-700">{icon}</span>
      <p className="mt-3 text-2xl font-bold text-slate-900 tabular-nums">{value}</p>
      <p className="text-sm text-slate-600">{label}</p>
      <p className="mt-2 text-xs text-slate-500">{hint}</p>
    </div>
  );
}

function Trend({ pct, count, previous }: { pct: number | null; count: number; previous: number }) {
  if (pct === null) {
    if (count > 0 && previous === 0) return <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">Nouveau</span>;
    return null;
  }
  if (pct === 0) return <span className="flex items-center gap-0.5 text-xs text-slate-500"><Minus className="h-3.5 w-3.5" /> stable</span>;
  const up = pct > 0;
  return (
    <span className={cn("flex items-center gap-0.5 text-xs font-medium", up ? "text-red-700" : "text-green-700")} title="Par rapport au mois précédent">
      {up ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
      {up ? "+" : ""}{pct} %
    </span>
  );
}
