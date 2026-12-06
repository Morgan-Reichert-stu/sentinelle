import Link from "next/link";
import { ArrowRight, Siren, Newspaper, Activity, MonitorPlay, ScanSearch, ShieldAlert, ShieldCheck, Users, Wallet } from "lucide-react";
import { getSession } from "@/core/auth/session";
import { createClient } from "@/lib/supabase/server";
import { daysAgoIso, eurRound, smartTime } from "@/lib/format";
import { cn } from "@/components/ui";
import { LEVEL_META, RiskChip, type Level } from "@/components/security/risk";
import { ScoreRing } from "@/components/security/score-ring";
import { resilience } from "@/core/resilience";
import { protectionSummary } from "@/core/protection/savings";
import { SubscribeForm } from "@/components/newsletter/subscribe-form";


const ENTITY_LABEL: Record<string, string> = { email: "Mail", payment: "Virement", bank_account: "IBAN" };

/** Accueil de la console : l'état de la protection, en un coup d'œil. */
export default async function HomePage() {
  const session = await getSession();
  const supabase = await createClient();
  const org = session.organization.id;
  const since = daysAgoIso(30);

  const [alerts, investigations, tiers, saved] = await Promise.all([
    supabase.from("alerts").select("id, level, title, status, created_at, investigations(summary)").eq("organization_id", org).order("created_at", { ascending: false }),
    supabase.from("investigations").select("id, entity_type, risk_level, risk_score, summary, started_at").eq("organization_id", org).eq("status", "completed").gte("started_at", since).order("started_at", { ascending: false }),
    supabase.from("counterparties").select("*", { count: "exact", head: true }).eq("organization_id", org),
    protectionSummary(org),
  ]);

  const allAlerts = alerts.data ?? [];
  const open = allAlerts.filter((a) => a.status === "open");
  const invs = investigations.data ?? [];
  const res = await resilience(session);

  return (
    <div className="space-y-4 p-3 sm:space-y-6 sm:p-5 xl:p-6">
      {/* Bandeau : état de la protection, score de résilience, prochaines actions */}
      <section className="relative overflow-hidden rounded-[24px] bg-brand-600 px-5 py-5 text-white sm:rounded-[28px] sm:px-7 sm:py-6">
        <div className="relative grid gap-6 lg:grid-cols-[1fr_auto]">
          <div className="min-w-0">
            <p className="text-sm text-brand-100">
              <span className="capitalize">{new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}</span> · {session.organization.name}
            </p>
            <h1 className="mt-1 text-2xl font-semibold leading-tight sm:text-[28px]">Bonjour {session.member.fullName.split(" ")[0]}</h1>
            <p className="mt-1 flex items-center gap-2 text-base text-white/95 sm:text-lg">
              {res.openAlerts ? (
                <><span className="size-2.5 rounded-full bg-amber-300" /> {res.openAlerts} situation{res.openAlerts > 1 ? "s" : ""} à vérifier</>
              ) : (
                <><span className="size-2.5 rounded-full bg-emerald-300" /> Votre entreprise est bien protégée</>
              )}
            </p>
            {res.actions.length > 0 && (
              <div className="mt-5">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-brand-100">À faire ensuite</p>
                <ul className="stagger grid gap-2 sm:grid-cols-3">
                  {res.actions.map((a, i) => (
                    <li key={a.href + a.label} className={i > 0 ? "hidden sm:block" : undefined}>
                      <Link href={a.href} className="glass group flex h-full items-start justify-between gap-2 rounded-2xl px-4 py-3 text-sm transition hover:bg-white hover:text-brand-700">
                        <span className="font-medium leading-snug">{a.label}</span>
                        <span className="shrink-0 text-xs opacity-75">{a.effort}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          <Link href="/protection" className="flex items-center gap-4 self-start rounded-2xl bg-white/10 p-4 text-white transition hover:bg-white/15 lg:flex-col lg:items-center lg:px-6">
            <ScoreRing score={res.score} color="#5eead4" size="xl" label={`Score de résilience : ${res.score} sur 100`} />
            <div className="lg:text-center">
              <p className="font-semibold">Résilience</p>
              <p className="text-xs text-brand-100">sur 100 · voir le détail</p>
            </div>
          </Link>
        </div>
      </section>

      {/* Mobile : les deux gestes du quotidien, en grand */}
      <section className="stagger grid grid-cols-2 gap-3 sm:hidden">
        <Link href="/verifier" className="flex flex-col justify-between gap-6 rounded-3xl bg-white p-4 shadow-sm ring-1 ring-slate-200 lift">
          <span className="w-fit rounded-2xl bg-brand-50 p-2.5 text-brand-600"><ScanSearch className="h-5 w-5" /></span>
          <span className="text-[15px] font-semibold leading-snug text-slate-900">Vérifier un IBAN, un mail, un numéro</span>
        </Link>
        <Link href="/a-traiter?f=mine" className="flex flex-col justify-between gap-6 rounded-3xl bg-white p-4 shadow-sm ring-1 ring-slate-200 lift">
          <span className={cn("w-fit rounded-2xl p-2.5", open.length ? "bg-amber-50 text-amber-600" : "bg-emerald-50 text-emerald-600")}>{open.length ? <ShieldAlert className="h-5 w-5" /> : <ShieldCheck className="h-5 w-5" />}</span>
          <span className="text-[15px] font-semibold leading-snug text-slate-900">{open.length ? `${open.length} situation${open.length > 1 ? "s" : ""} à traiter` : "Rien à traiter"}</span>
        </Link>
        <p className="col-span-2 rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <span className="font-semibold">{eurRound(saved.protectedAmount)}</span> protégés · {saved.fraudsStopped} fraude{saved.fraudsStopped > 1 ? "s" : ""} déjouée{saved.fraudsStopped > 1 ? "s" : ""}{saved.atStake > 0 && <> · {eurRound(saved.atStake)} en jeu</>}
        </p>
      </section>

      {/* Indicateurs */}
      <section className="stagger hidden gap-4 sm:grid sm:grid-cols-2 xl:grid-cols-4">
        <Tile icon={ShieldAlert} label="Alertes à traiter" value={String(open.length)} hint={`${allAlerts.length} au total`} href="/a-traiter" tone="amber" />
        <Tile icon={Wallet} label="Argent protégé" value={eurRound(saved.protectedAmount)} hint={`${saved.fraudsStopped} fraude${saved.fraudsStopped > 1 ? "s" : ""} déjouée${saved.fraudsStopped > 1 ? "s" : ""} · ${eurRound(saved.atStake)} en jeu à traiter`} href="/a-traiter" tone="green" />
        <Tile icon={Activity} label="Analyses sur 30 jours" value={String(invs.length)} hint="Mails, virements, IBAN" href="/a-traiter" />
        <Tile icon={Users} label="Partenaires surveillés" value={String(tiers.count ?? 0)} hint="Fiches d'identité à jour" href="/partenaires" tone="violet" />
      </section>

      {/* Urgence : l'argent est déjà parti */}
      <Link href="/urgence" className="lift flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50/60 px-4 py-3 text-sm text-red-900 hover:bg-red-50">
        <Siren className="h-5 w-5 shrink-0 text-red-600" />
        <span className="flex-1"><span className="font-semibold">Vous avez déjà payé un fraudeur ?</span> Chaque heure compte : suivez la procédure d&apos;urgence.</span>
        <ArrowRight className="h-4 w-4 shrink-0" />
      </Link>

      {/* Bilan de la semaine : le travail fait en silence */}
      <section className="enter rounded-2xl border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-semibold">Votre semaine avec Sentinelle</h2>
          <p className="text-xs text-slate-500">7 derniers jours</p>
        </div>
        <ul className="stagger mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
          {[
            { v: saved.week.emails, l: "mails vérifiés" },
            { v: saved.week.payments, l: "virements contrôlés" },
            { v: saved.week.invoices + saved.week.ibans, l: "factures et IBAN" },
            { v: saved.week.alerts, l: "alertes levées" },
            { v: saved.week.fraudsStopped, l: "fraudes déjouées" },
            { v: eurRound(saved.week.protectedAmount), l: "protégés cette semaine" },
          ].map((k) => (
            <li key={k.l} className="rounded-xl bg-surface-2/70 px-3 py-2.5">
              <p className="text-xl font-semibold tabular-nums text-slate-900">{k.v}</p>
              <p className="text-xs text-slate-500">{k.l}</p>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm text-slate-600">
          {saved.week.fraudsStopped > 0
            ? `Cette semaine, Sentinelle a évité ${saved.week.fraudsStopped} paiement${saved.week.fraudsStopped > 1 ? "s" : ""} frauduleux. Rien n'est parti.`
            : saved.openCount > 0
              ? `${saved.openCount} situation${saved.openCount > 1 ? "s" : ""} attend${saved.openCount > 1 ? "ent" : ""} votre décision : ${eurRound(saved.atStake)} en jeu.`
              : "Tout ce qui est passé par Sentinelle était légitime. Bonne semaine !"}
          {" "}Depuis le début : <span className="font-semibold text-emerald-700">{eurRound(saved.protectedAmount)} protégés</span>.
        </p>
      </section>

      <div className="grid gap-6 xl:grid-cols-5">
        {/* À vérifier */}
        <section className="rounded-2xl border bg-card p-5 xl:col-span-3">
          <Header icon={ShieldAlert} title="À vérifier" href="/a-traiter" />
          {open.length ? (
            <ul className="space-y-1">
              {open.map((a) => {
                const m = LEVEL_META[a.level as Level];
                const Icon = m.icon;
                return (
                  <li key={a.id}>
                    <Link href={`/a-traiter?item=alert:${a.id}`} className="flex items-start gap-3 rounded-2xl px-3 py-3 transition hover:bg-surface-2">
                      <span className={cn("mt-0.5 rounded-xl p-2", m.chip)}><Icon className="h-4 w-4" /></span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-slate-900">{a.title}</p>
                        <p className="line-clamp-2 text-[13px] text-slate-500">{a.investigations?.summary}</p>
                      </div>
                      <span className="shrink-0 text-xs text-slate-400">{smartTime(a.created_at)}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="flex items-center gap-2 rounded-2xl bg-emerald-50 px-4 py-6 text-sm text-emerald-800">
              <ShieldCheck className="h-5 w-5" /> Tout est sous contrôle.
            </p>
          )}
        </section>

        {/* Activité de l'IA */}
        <section className="hidden rounded-2xl border bg-card p-5 sm:block xl:col-span-2">
          <Header icon={Activity} title="Dernières analyses" href="/a-traiter" />
          <ul className="divide-y divide-slate-100">
            {invs.slice(0, 8).map((i) => (
              <li key={i.id} className="flex items-center gap-3 py-2.5">
                <span className="w-16 shrink-0 text-xs font-medium uppercase tracking-wide text-slate-400">{ENTITY_LABEL[i.entity_type] ?? i.entity_type}</span>
                <p className="min-w-0 flex-1 truncate text-sm text-slate-700">{i.summary}</p>
                <RiskChip level={(i.risk_level ?? "none") as Level} />
              </li>
            ))}
            {!invs.length && <li className="py-4 text-sm text-slate-500">Aucune analyse récente.</li>}
          </ul>
        </section>
      </div>

      {/* Newsletter : le mois de la fraude */}
      <section className="grid items-center gap-4 rounded-2xl border bg-card p-5 md:grid-cols-[1fr_minmax(0,22rem)]">
        <div>
          <h2 className="flex items-center gap-2 font-semibold"><Newspaper className="h-4 w-4 text-brand-600" /> Le mois de la fraude</h2>
          <p className="mt-1 text-sm text-slate-500">
            Chaque mois : les attaques les plus fréquentes sur le réseau, en chiffres, et 3 réflexes pour les éviter.{" "}
            <Link href="/newsletter" className="font-medium text-brand-700 hover:underline">Lire le numéro du mois</Link>
          </p>
        </div>
        <SubscribeForm defaultEmail={session.email} />
      </section>

      {/* Démo */}
      <Link href="/demo" className="group flex items-center gap-5 rounded-2xl border border-dashed border-brand-300 bg-brand-50/50 p-6 transition hover:bg-brand-50">
        <span className="rounded-2xl bg-brand-600 p-3 text-white"><MonitorPlay className="h-6 w-6" /></span>
        <div className="flex-1">
          <p className="font-semibold text-slate-900">Voir Sentinelle en situation réelle</p>
          <p className="text-sm text-slate-500">Bureau simulé : messagerie, agenda et banque en ligne, avec Sentinelle intégré. Activez ou désactivez la protection pour comparer.</p>
        </div>
        <ArrowRight className="h-5 w-5 text-brand-600 transition group-hover:translate-x-1" />
      </Link>
    </div>
  );
}

function Header({ icon: Icon, title, href }: { icon: typeof ShieldAlert; title: string; href: string }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800"><Icon className="h-4 w-4 text-slate-400" />{title}</h2>
      <Link href={href} className="flex items-center gap-1 text-xs font-medium text-brand-600 hover:underline">Voir tout <ArrowRight className="h-3 w-3" /></Link>
    </div>
  );
}

function Tile({ icon: Icon, label, value, hint, href, tone = "blue" }: { icon: typeof ShieldAlert; label: string; value: string; hint: string; href: string; tone?: "blue" | "green" | "amber" | "violet" }) {
  const tones = { blue: "bg-brand-50 text-brand-600", green: "bg-emerald-50 text-emerald-600", amber: "bg-amber-50 text-amber-600", violet: "bg-violet-50 text-violet-600" };
  return (
    <Link href={href} className="lift group rounded-2xl border bg-card p-5 hover:border-brand-200 hover:shadow-soft">
      <div className="flex items-center justify-between">
        <span className={cn("rounded-xl p-2", tones[tone])}><Icon className="h-4 w-4" /></span>
        <ArrowRight className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-brand-600" />
      </div>
      <p className="mt-4 text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
      <p className="text-sm font-medium text-slate-700">{label}</p>
      <p className="text-xs text-slate-400">{hint}</p>
    </Link>
  );
}
