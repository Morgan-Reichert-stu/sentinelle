import Link from "next/link";
import { ArrowRight, Activity, Building2, Inbox, MonitorPlay, ShieldAlert, ShieldCheck, SlidersHorizontal, Users, Wallet } from "lucide-react";
import { getSession } from "@/core/auth/session";
import { createClient } from "@/lib/supabase/server";
import { daysAgoIso, eurRound, smartTime } from "@/lib/format";
import { cn } from "@/components/ui";
import { LEVEL_META, RiskChip, type Level } from "@/components/security/risk";

const QUICK = [
  { label: "À traiter", href: "/a-traiter", icon: Inbox },
  { label: "Partenaires", href: "/partenaires", icon: Users },
  { label: "Mon entreprise", href: "/reseau", icon: Building2 },
  { label: "Réglages", href: "/settings", icon: SlidersHorizontal },
  { label: "Bureau simulé", href: "/demo", icon: MonitorPlay },
];

const ENTITY_LABEL: Record<string, string> = { email: "Mail", payment: "Virement", bank_account: "IBAN" };

/** Accueil de la console : l'état de la protection, en un coup d'œil. */
export default async function HomePage() {
  const session = await getSession();
  const supabase = await createClient();
  const org = session.organization.id;
  const since = daysAgoIso(30);

  const [alerts, investigations, interceptedPayments, tiers] = await Promise.all([
    supabase.from("alerts").select("id, level, title, status, created_at, investigations(summary)").eq("organization_id", org).order("created_at", { ascending: false }),
    supabase.from("investigations").select("id, entity_type, risk_level, risk_score, summary, started_at").eq("organization_id", org).eq("status", "completed").gte("started_at", since).order("started_at", { ascending: false }),
    supabase.from("alerts").select("entity_id").eq("organization_id", org).eq("entity_type", "payment"),
    supabase.from("counterparties").select("*", { count: "exact", head: true }).eq("organization_id", org),
  ]);

  const allAlerts = alerts.data ?? [];
  const open = allAlerts.filter((a) => a.status === "open");
  const invs = investigations.data ?? [];
  const paymentIds = (interceptedPayments.data ?? []).map((a) => a.entity_id).filter((x): x is string => !!x);
  const { data: alertedPayments } = paymentIds.length
    ? await supabase.from("payments").select("amount").in("id", paymentIds)
    : { data: [] as { amount: number }[] };
  const protectedAmount = (alertedPayments ?? []).reduce((s, p) => s + Number(p.amount), 0);

  return (
    <div className="space-y-6 p-5 xl:p-6">
      {/* Bandeau */}
      <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-brand-600 via-brand-600 to-indigo-700 px-7 pb-7 pt-6 text-white">
        <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-white/10" />
        <div className="absolute bottom-0 right-1/3 h-40 w-40 translate-y-1/2 rounded-full bg-white/5" />
        <span className="glass relative rounded-full px-3 py-1 text-xs capitalize">
          {new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}
        </span>
        <h1 className="relative mt-5 text-3xl font-semibold tracking-tight">Bonjour {session.member.fullName.split(" ")[0]} 👋</h1>
        <p className="relative mt-1 text-brand-100">
          {open.length
            ? `${open.length} situation${open.length > 1 ? "s" : ""} mérite${open.length > 1 ? "nt" : ""} votre attention. Sentinelle veille sur le reste.`
            : "Aucune situation à vérifier. Sentinelle veille en arrière-plan."}
        </p>
        <div className="relative mt-6 flex flex-wrap gap-5">
          {QUICK.map(({ label, href, icon: Icon }) => (
            <Link key={label} href={href} className="group flex w-20 flex-col items-center gap-2 text-center text-xs text-brand-50">
              <span className="glass flex h-12 w-12 items-center justify-center rounded-full transition group-hover:bg-white group-hover:text-brand-600">
                <Icon className="h-5 w-5" />
              </span>
              {label}
            </Link>
          ))}
        </div>
      </section>

      {/* Indicateurs */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Tile icon={ShieldAlert} label="Alertes à traiter" value={String(open.length)} hint={`${allAlerts.length} au total`} href="/a-traiter" tone="amber" />
        <Tile icon={Wallet} label="Virements suspects interceptés" value={eurRound(protectedAmount)} hint="Avant leur envoi" href="/a-traiter" tone="green" />
        <Tile icon={Activity} label="Analyses sur 30 jours" value={String(invs.length)} hint="Mails, virements, IBAN" href="/a-traiter" />
        <Tile icon={Users} label="Partenaires surveillés" value={String(tiers.count ?? 0)} hint="Fiches d'identité à jour" href="/partenaires" tone="violet" />
      </section>

      <div className="grid gap-6 xl:grid-cols-5">
        {/* À vérifier */}
        <section className="rounded-3xl border border-slate-200 p-5 xl:col-span-3">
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
        <section className="rounded-3xl border border-slate-200 p-5 xl:col-span-2">
          <Header icon={Activity} title="Dernières analyses" href="/a-traiter" />
          <ul className="divide-y divide-slate-100">
            {invs.slice(0, 8).map((i) => (
              <li key={i.id} className="flex items-center gap-3 py-2.5">
                <span className="w-16 shrink-0 text-[11px] font-medium uppercase tracking-wide text-slate-400">{ENTITY_LABEL[i.entity_type] ?? i.entity_type}</span>
                <p className="min-w-0 flex-1 truncate text-sm text-slate-700">{i.summary}</p>
                <RiskChip level={(i.risk_level ?? "none") as Level} />
              </li>
            ))}
            {!invs.length && <li className="py-4 text-sm text-slate-500">Aucune analyse récente.</li>}
          </ul>
        </section>
      </div>

      {/* Démo */}
      <Link href="/demo" className="group flex items-center gap-5 rounded-3xl border border-dashed border-brand-300 bg-brand-50/50 p-6 transition hover:bg-brand-50">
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
    <Link href={href} className="group rounded-3xl border border-slate-200 p-5 transition hover:border-brand-200 hover:shadow-soft">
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
