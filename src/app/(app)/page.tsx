import Link from "next/link";
import { ArrowRight, MonitorPlay, ScanSearch, ShieldAlert, ShieldCheck } from "lucide-react";
import { getSession } from "@/core/auth/session";
import { createClient } from "@/lib/supabase/server";
import { daysAgoIso, eurRound, smartTime } from "@/lib/format";
import { cn } from "@/components/ui";
import { LEVEL_META, type Level } from "@/components/security/risk";
import { ScoreRing } from "@/components/security/score-ring";
import { resilience } from "@/core/resilience";
import { protectionSummary } from "@/core/protection/savings";


const ENTITY_LABEL: Record<string, string> = { email: "Mail", payment: "Virement", bank_account: "IBAN", invoice: "Facture", honeypot: "Piège" };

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

  const firstName = session.member.fullName.split(" ")[0];
  const hour = Number(new Intl.DateTimeFormat("fr-FR", { hour: "numeric", hour12: false, timeZone: "Europe/Paris" }).format(new Date()));
  const hello = hour < 5 || hour >= 18 ? "Bonsoir" : "Bonjour";
  const today = new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Paris" });
  const w = saved.week;
  const checked = w.emails + w.payments + w.invoices + w.ibans;
  const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n > 1 ? many : one}`;
  const scoreWord = res.score >= 80 ? "solide" : res.score >= 60 ? "en bonne voie" : "à renforcer";

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-6 sm:space-y-10 sm:px-8 sm:py-10">
      {/* Le mot du jour : l'état de la protection, écrit comme un collègue le dirait */}
      <section className="enter grid gap-6 lg:grid-cols-[1fr_auto] lg:gap-10">
        <div className="min-w-0">
          <p className="text-sm text-slate-500">
            {today.charAt(0).toUpperCase() + today.slice(1)} · {session.organization.name}
          </p>
          <h1 className="mt-2 text-[34px] font-medium leading-tight text-slate-900 sm:text-[44px]">
            {hello}{" "}
            <span className="relative inline-block">
              {firstName}
              <svg viewBox="0 0 120 12" preserveAspectRatio="none" className="absolute -bottom-1.5 left-0 h-2.5 w-full text-brand-500" aria-hidden>
                <path d="M2 8 C 22 2, 38 11, 60 6 S 98 3, 118 7" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
            </span>
            ,
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-slate-700 sm:text-xl sm:leading-relaxed">
            {checked > 0 ? (
              <>
                Cette semaine, j&apos;ai relu pour vous {plural(w.emails, "mail")}, {plural(w.payments, "virement")} et {plural(w.invoices + w.ibans, "facture ou IBAN", "factures et IBAN")}.{" "}
              </>
            ) : (
              <>Je veille sur vos mails, vos virements et vos factures. </>
            )}
            {open.length > 0 ? (
              <>
                <Link href="/a-traiter" className="marker hover:opacity-80">{plural(open.length, "situation")}</Link> {open.length > 1 ? "attendent" : "attend"} votre regard
                {saved.atStake > 0 && <>, pour {eurRound(saved.atStake)} en jeu</>}.
              </>
            ) : (
              <>
                <span className="marker-ok">Tout va bien</span> : rien n&apos;attend votre décision.
              </>
            )}
            {w.fraudsStopped > 0 && (
              <>
                {" "}
                <span className="marker-ok">{plural(w.fraudsStopped, "fraude déjouée", "fraudes déjouées")}</span> ces sept derniers jours, rien n&apos;est parti.
              </>
            )}
          </p>
          <p className="mt-4 text-sm text-slate-500">— Sentinelle, qui relit avant que vous payiez</p>
        </div>
        <Link href="/protection" className="lift flex items-center gap-4 self-start rounded-3xl border bg-canvas/60 p-4 lg:flex-col lg:px-7 lg:py-6 lg:text-center" aria-label={`Score de résilience : ${res.score} sur 100, ${scoreWord}`}>
          <ScoreRing score={res.score} color="#1a56cf" size="xl" label={`Score de résilience : ${res.score} sur 100`} />
          <div>
            <p className="font-semibold text-slate-900">Résilience {scoreWord}</p>
            <p className="text-xs text-slate-500">Voir ce qui compte dans ce score</p>
          </div>
        </Link>
      </section>

      {/* Mobile : les deux gestes du quotidien, en grand */}
      <section className="stagger grid grid-cols-2 gap-3 sm:hidden">
        <Link href="/verifier" className="lift flex flex-col justify-between gap-6 rounded-3xl border bg-white p-4">
          <span className="w-fit rounded-2xl bg-brand-50 p-2.5 text-brand-600"><ScanSearch className="h-5 w-5" /></span>
          <span className="text-[15px] font-semibold leading-snug text-slate-900">Vérifier un IBAN, un mail, un numéro</span>
        </Link>
        <Link href="/a-traiter?f=mine" className="lift flex flex-col justify-between gap-6 rounded-3xl border bg-white p-4">
          <span className={cn("w-fit rounded-2xl p-2.5", open.length ? "bg-amber-50 text-amber-600" : "bg-emerald-50 text-emerald-600")}>{open.length ? <ShieldAlert className="h-5 w-5" /> : <ShieldCheck className="h-5 w-5" />}</span>
          <span className="text-[15px] font-semibold leading-snug text-slate-900">{open.length ? `${plural(open.length, "situation")} à traiter` : "Rien à traiter"}</span>
        </Link>
      </section>

      {/* Par où commencer : trois gestes au plus, numérotés */}
      {res.actions.length > 0 && (
        <section>
          <h2 className="text-xl font-medium text-slate-900">Par où commencer</h2>
          <ol className="stagger mt-3 grid gap-3 sm:grid-cols-3">
            {res.actions.map((a, i) => (
              <li key={a.href + a.label}>
                <Link href={a.href} className="lift group flex h-full items-start gap-3 rounded-2xl border bg-white p-4 hover:border-brand-300">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-slate-900 font-heading text-sm text-white">{i + 1}</span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium leading-snug text-slate-900">{a.label}</span>
                    <span className="mt-1 block text-xs text-slate-500">{a.effort}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}

      <div className="grid gap-8 xl:grid-cols-5 xl:gap-10">
        {/* Ce qui attend votre regard */}
        <section className="xl:col-span-3">
          <Header title="Ce qui attend votre regard" href="/a-traiter" />
          {open.length ? (
            <ul className="stagger divide-y divide-slate-200 border-y border-slate-200">
              {open.slice(0, 6).map((a) => {
                const m = LEVEL_META[a.level as Level];
                const Icon = m.icon;
                return (
                  <li key={a.id}>
                    <Link href={`/a-traiter?item=alert:${a.id}`} className="group flex items-start gap-3 py-3.5 transition hover:bg-canvas/70 sm:px-2">
                      <span className={cn("mt-0.5 rounded-xl p-2", m.chip)}><Icon className="h-4 w-4" /></span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[15px] font-semibold text-slate-900 group-hover:text-brand-700">{a.title}</p>
                        <p className="line-clamp-2 text-[13px] leading-relaxed text-slate-500">{a.investigations?.summary}</p>
                      </div>
                      <span className="shrink-0 pt-0.5 text-xs text-slate-400">{smartTime(a.created_at)}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="flex items-center gap-3 rounded-2xl bg-emerald-50 px-5 py-6 text-emerald-900">
              <ShieldCheck className="h-5 w-5 shrink-0" /> Rien à vérifier. Profitez-en pour souffler.
            </p>
          )}
          {open.length > 6 && <p className="mt-2 text-sm text-slate-500">et {open.length - 6} autre{open.length - 6 > 1 ? "s" : ""} dans « À traiter ».</p>}
        </section>

        {/* Pendant que vous travailliez */}
        <section className="hidden sm:block xl:col-span-2">
          <Header title="Pendant que vous travailliez" href="/a-traiter" />
          <ol className="relative space-y-4 border-l border-slate-200 pl-5">
            {invs.slice(0, 6).map((i) => {
              const level = (i.risk_level ?? "none") as Level;
              const quiet = level === "none" || level === "low";
              return (
                <li key={i.id} className="relative">
                  <span className={cn("absolute -left-[25.5px] top-1.5 size-2.5 rounded-full ring-4 ring-white", quiet ? "bg-emerald-400" : level === "medium" ? "bg-amber-400" : "bg-red-500")} />
                  <p className="text-xs text-slate-400">{ENTITY_LABEL[i.entity_type] ?? "Analyse"} · {smartTime(i.started_at)}</p>
                  <p className="line-clamp-2 text-sm leading-snug text-slate-700">{i.summary}</p>
                </li>
              );
            })}
            {!invs.length && <li className="text-sm text-slate-500">Rien à signaler pour l&apos;instant.</li>}
          </ol>
        </section>
      </div>

      {/* Depuis le début : trois faits, sans tableau */}
      <section className="grid gap-px overflow-hidden rounded-3xl border bg-slate-200 sm:grid-cols-3">
        <Fact value={eurRound(saved.protectedAmount)} label="protégés depuis le début" detail={`${plural(saved.fraudsStopped, "fraude déjouée", "fraudes déjouées")}`} href="/a-traiter" />
        <Fact value={String(invs.length)} label="analyses en 30 jours" detail="Mails, virements, factures, IBAN" href="/a-traiter" />
        <Fact value={String(tiers.count ?? 0)} label={`partenaire${(tiers.count ?? 0) > 1 ? "s" : ""} dans votre carnet`} detail="Fournisseurs et clients suivis" href="/partenaires" />
      </section>

      {/* Démo */}
      <Link href="/demo" className="group flex items-center gap-4 rounded-2xl px-1 text-sm text-slate-600 hover:text-brand-700">
        <MonitorPlay className="h-5 w-5 shrink-0 text-brand-600" />
        <span><span className="font-semibold text-slate-900 group-hover:text-brand-700">Voir Sentinelle en situation réelle.</span> Un bureau simulé : messagerie, agenda et banque, avec et sans protection.</span>
        <ArrowRight className="h-4 w-4 shrink-0 transition group-hover:translate-x-1" />
      </Link>
    </div>
  );
}

function Header({ title, href }: { title: string; href: string }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-3">
      <h2 className="text-xl font-medium text-slate-900">{title}</h2>
      <Link href={href} className="flex shrink-0 items-center gap-1 text-xs font-medium text-brand-600 hover:underline">Voir tout <ArrowRight className="h-3 w-3" /></Link>
    </div>
  );
}

function Fact({ value, label, detail, href }: { value: string; label: string; detail: string; href: string }) {
  return (
    <Link href={href} className="group bg-white px-6 py-5 transition hover:bg-canvas/60">
      <p className="font-heading text-3xl font-medium tabular-nums text-slate-900">{value}</p>
      <p className="mt-0.5 text-sm font-medium text-slate-700 group-hover:text-brand-700">{label}</p>
      <p className="text-xs text-slate-400">{detail}</p>
    </Link>
  );
}
