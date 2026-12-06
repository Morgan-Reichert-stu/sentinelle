import Link from "next/link";
import { ArrowRight, ScanSearch } from "lucide-react";
import { getSession } from "@/core/auth/session";
import { createClient } from "@/lib/supabase/server";
import { daysAgoIso, eurRound, smartTime } from "@/lib/format";
import { cn } from "@/components/ui";
import { resilience } from "@/core/resilience";
import { protectionSummary } from "@/core/protection/savings";
import { SubscribeForm } from "@/components/newsletter/subscribe-form";

/**
 * ACCUEIL — style « service public » : lisible avant d'être joli.
 * Un titre, une phrase d'état et une seule action principale ; « À faire » en liste numérotée ;
 * les alertes dans un vrai tableau ; les chiffres clés dans une colonne de résumé.
 * Couleurs réservées aux statuts, toujours accompagnées d'un texte.
 */
const LEVEL: Record<string, { label: string; cls: string }> = {
  critical: { label: "Critique", cls: "border-red-700 bg-red-50 text-red-800" },
  high: { label: "Élevé", cls: "border-orange-600 bg-orange-50 text-orange-800" },
  medium: { label: "Moyen", cls: "border-amber-600 bg-amber-50 text-amber-800" },
  low: { label: "Faible", cls: "border-slate-400 bg-slate-50 text-slate-700" },
};
const STATUS: Record<string, { label: string; cls: string }> = {
  open: { label: "À traiter", cls: "text-slate-900" },
  fraud: { label: "Fraude confirmée", cls: "text-red-800" },
  legit: { label: "Légitime", cls: "text-emerald-800" },
  dismissed: { label: "Écartée", cls: "text-slate-500" },
};

export default async function HomePage() {
  const session = await getSession();
  const supabase = await createClient();
  const org = session.organization.id;

  const [alerts, investigations, tiers, saved] = await Promise.all([
    supabase.from("alerts").select("id, level, title, status, created_at, amount_at_stake").eq("organization_id", org).order("created_at", { ascending: false }).limit(8),
    supabase.from("investigations").select("*", { count: "exact", head: true }).eq("organization_id", org).eq("status", "completed").gte("started_at", daysAgoIso(30)),
    supabase.from("counterparties").select("*", { count: "exact", head: true }).eq("organization_id", org),
    protectionSummary(org),
  ]);
  const list = alerts.data ?? [];
  const res = await resilience(session);
  const firstName = session.member.fullName.split(" ")[0];
  const today = new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-8">
      {/* En-tête */}
      <header>
        <p className="text-sm text-slate-500"><span className="capitalize">{today}</span> · {session.organization.name}</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">Bonjour {firstName}</h1>
      </header>

      {/* État : une phrase, une action */}
      <section
        aria-label="État de la protection"
        className={cn("mt-6 flex flex-col gap-4 border-l-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between", saved.openCount ? "border-amber-500 bg-amber-50/70" : "border-emerald-600 bg-emerald-50/70")}
      >
        <div>
          <p className="text-lg font-semibold text-slate-900">
            {saved.openCount
              ? `${saved.openCount} situation${saved.openCount > 1 ? "s" : ""} attend${saved.openCount > 1 ? "ent" : ""} votre décision`
              : "Aucune situation en attente"}
          </p>
          <p className="mt-0.5 text-[15px] text-slate-700">
            {saved.openCount
              ? `${eurRound(saved.atStake)} sont en jeu. Vérifiez avant de payer ou de répondre.`
              : "Tout ce qui est passé par Sentinelle a été vérifié."}
          </p>
        </div>
        <Link
          href={saved.openCount ? "/a-traiter" : "/verifier"}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-md bg-brand-700 px-5 py-2.5 text-[15px] font-semibold text-white transition hover:bg-brand-800"
        >
          {saved.openCount ? "Traiter maintenant" : "Vérifier un IBAN ou un mail"} <ArrowRight className="h-4 w-4" />
        </Link>
      </section>

      {/* Mobile : le geste du quotidien */}
      <Link href="/verifier" className="mt-4 flex items-center gap-3 rounded-md border border-slate-300 px-4 py-3 text-[15px] font-medium text-slate-900 sm:hidden">
        <ScanSearch className="h-5 w-5 text-brand-700" /> Vérifier un IBAN, un mail, un numéro
        <ArrowRight className="ml-auto h-4 w-4 text-slate-400" />
      </Link>

      <div className="mt-10 grid gap-10 lg:grid-cols-3">
        {/* Colonne principale */}
        <div className="space-y-10 lg:col-span-2">
          {res.actions.length > 0 && (
            <section aria-labelledby="todo-title">
              <h2 id="todo-title" className="text-xl font-semibold text-slate-900">À faire</h2>
              <p className="mt-1 text-sm text-slate-500">Dans cet ordre, pour renforcer votre protection.</p>
              <ol className="mt-4 divide-y divide-slate-200 border-y border-slate-200">
                {res.actions.map((a, i) => (
                  <li key={a.href + a.label}>
                    <Link href={a.href} className="group flex items-center gap-4 py-3.5">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-slate-300 text-sm font-semibold text-slate-700">{i + 1}</span>
                      <span className="flex-1 text-[15px] font-medium text-slate-900 group-hover:text-brand-700 group-hover:underline">{a.label}</span>
                      <span className="shrink-0 text-sm tabular-nums text-slate-500">{a.effort}</span>
                      <ArrowRight className="h-4 w-4 shrink-0 text-slate-300 group-hover:text-brand-700" />
                    </Link>
                  </li>
                ))}
              </ol>
            </section>
          )}

          <section aria-labelledby="alerts-title">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="alerts-title" className="text-xl font-semibold text-slate-900">Dernières alertes</h2>
              <Link href="/a-traiter" className="text-sm font-medium text-brand-700 underline underline-offset-2">Tout voir</Link>
            </div>
            {list.length ? (
              <>
                {/* Tableau (ordinateur) */}
                <table className="mt-4 hidden w-full border-collapse text-[15px] sm:table">
                  <thead>
                    <tr className="border-b-2 border-slate-900 text-left text-sm text-slate-600">
                      <th scope="col" className="py-2 pr-4 font-semibold">Date</th>
                      <th scope="col" className="py-2 pr-4 font-semibold">Objet</th>
                      <th scope="col" className="py-2 pr-4 font-semibold">Gravité</th>
                      <th scope="col" className="py-2 pr-4 text-right font-semibold">En jeu</th>
                      <th scope="col" className="py-2 font-semibold">Statut</th>
                    </tr>
                  </thead>
                  <tbody>
                    {list.map((a) => (
                      <tr key={a.id} className="border-b border-slate-200 align-top">
                        <td className="whitespace-nowrap py-3 pr-4 text-sm tabular-nums text-slate-500">{smartTime(a.created_at)}</td>
                        <td className="py-3 pr-4">
                          <Link href={`/a-traiter?item=alert:${a.id}`} className="font-medium text-slate-900 hover:text-brand-700 hover:underline">{a.title}</Link>
                        </td>
                        <td className="py-3 pr-4"><LevelTag level={a.level} /></td>
                        <td className="whitespace-nowrap py-3 pr-4 text-right tabular-nums text-slate-700">{a.amount_at_stake ? eurRound(a.amount_at_stake) : "—"}</td>
                        <td className={cn("whitespace-nowrap py-3 text-sm font-medium", STATUS[a.status]?.cls)}>{STATUS[a.status]?.label ?? a.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {/* Liste (mobile) */}
                <ul className="mt-4 divide-y divide-slate-200 border-y border-slate-200 sm:hidden">
                  {list.map((a) => (
                    <li key={a.id}>
                      <Link href={`/a-traiter?item=alert:${a.id}`} className="block py-3">
                        <p className="text-[15px] font-medium text-slate-900">{a.title}</p>
                        <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-500">
                          <LevelTag level={a.level} /> <span className={STATUS[a.status]?.cls}>{STATUS[a.status]?.label}</span> · {smartTime(a.created_at)}
                        </p>
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="mt-4 border-y border-slate-200 py-6 text-[15px] text-slate-600">Aucune alerte pour l&apos;instant.</p>
            )}
          </section>
        </div>

        {/* Colonne de résumé */}
        <aside className="space-y-10">
          <section aria-labelledby="kpi-title">
            <h2 id="kpi-title" className="text-xl font-semibold text-slate-900">En chiffres</h2>
            <dl className="mt-4 divide-y divide-slate-200 border-y border-slate-200">
              <Kpi label="Argent protégé" value={eurRound(saved.protectedAmount)} hint={`${saved.fraudsStopped} fraude${saved.fraudsStopped > 1 ? "s" : ""} déjouée${saved.fraudsStopped > 1 ? "s" : ""}`} href="/a-traiter" />
              <Kpi label="Situations en attente" value={String(saved.openCount)} hint={saved.atStake ? `${eurRound(saved.atStake)} en jeu` : "Rien en jeu"} href="/a-traiter" />
              <Kpi label="Partenaires surveillés" value={String(tiers.count ?? 0)} hint="Fiches d'identité" href="/partenaires" />
              <Kpi label="Résilience" value={`${res.score} / 100`} hint="Voir le détail" href="/protection" />
              <Kpi label="Analyses (30 jours)" value={String(investigations.count ?? 0)} hint="Mails, virements, IBAN" href="/a-traiter" />
            </dl>
          </section>

          <section aria-labelledby="week-title">
            <h2 id="week-title" className="text-xl font-semibold text-slate-900">Cette semaine</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-slate-700">
              {saved.week.emails} mail{saved.week.emails > 1 ? "s" : ""} et {saved.week.payments} virement{saved.week.payments > 1 ? "s" : ""} vérifiés, {saved.week.alerts} alerte{saved.week.alerts > 1 ? "s" : ""} levée{saved.week.alerts > 1 ? "s" : ""}.{" "}
              {saved.week.fraudsStopped > 0
                ? `${saved.week.fraudsStopped} paiement${saved.week.fraudsStopped > 1 ? "s" : ""} frauduleux évité${saved.week.fraudsStopped > 1 ? "s" : ""} (${eurRound(saved.week.protectedAmount)}).`
                : "Aucune fraude confirmée."}
            </p>
          </section>

          <section aria-labelledby="news-title" className="border-t border-slate-200 pt-6">
            <h2 id="news-title" className="text-base font-semibold text-slate-900">Le mois de la fraude</h2>
            <p className="mb-3 mt-1 text-sm text-slate-600">
              Les attaques les plus fréquentes et les bons réflexes, une fois par mois.{" "}
              <Link href="/newsletter" className="font-medium text-brand-700 underline underline-offset-2">Lire le numéro</Link>
            </p>
            <SubscribeForm defaultEmail={session.email} />
          </section>
        </aside>
      </div>
    </div>
  );
}

function LevelTag({ level }: { level: string }) {
  const m = LEVEL[level] ?? LEVEL.low;
  return <span className={cn("inline-block whitespace-nowrap border-l-[3px] px-1.5 py-0.5 text-xs font-semibold", m.cls)}>{m.label}</span>;
}

function Kpi({ label, value, hint, href }: { label: string; value: string; hint: string; href: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-3">
      <dt>
        <Link href={href} className="text-[15px] text-slate-700 hover:text-brand-700 hover:underline">{label}</Link>
        <span className="block text-xs text-slate-500">{hint}</span>
      </dt>
      <dd className="text-lg font-semibold tabular-nums text-slate-900">{value}</dd>
    </div>
  );
}
