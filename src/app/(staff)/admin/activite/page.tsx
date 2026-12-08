import { requireStaff } from "@/core/staff/staff";
import { AREA_LABELS, type ActivityArea } from "@/core/activity/track";
import { daySeries, lastDays, loadSeries, loadTop } from "@/core/activity/stats";
import { PageTitle, Panel, StatStrip, Table, Td, Tabs, ListHeader, qs, sp } from "../_ui/ui";

export const metadata = { title: "Statistiques d'activité" };

const PERIODS = [7, 30, 90, 365] as const;
const AREAS = Object.keys(AREA_LABELS) as ActivityArea[];
const fmt = (n: number) => n.toLocaleString("fr-FR");

/** Histogramme quotidien simple (barres), avec un tableau équivalent pour les lecteurs d'écran juste en dessous. */
function DailyBars({ days, values, label }: { days: string[]; values: number[]; label: string }) {
  const max = Math.max(1, ...values);
  const w = 900, h = 180, bw = w / values.length;
  const step = Math.ceil(values.length / 8);
  return (
    <figure>
      <svg role="img" aria-label={`${label}, par jour`} viewBox={`0 0 ${w} ${h + 22}`} className="h-auto w-full">
        {[0.25, 0.5, 0.75, 1].map((f) => (
          <line key={f} x1="0" x2={w} y1={h - f * h} y2={h - f * h} stroke="#e5e7eb" strokeWidth="1" />
        ))}
        {values.map((v, i) => (
          <rect key={days[i]} x={i * bw + bw * 0.15} y={h - (v / max) * h} width={bw * 0.7} height={(v / max) * h} fill="#1a56cf" rx="1">
            <title>{`${new Date(days[i]).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })} : ${fmt(v)}`}</title>
          </rect>
        ))}
        {days.map((d, i) =>
          i % step === 0 ? (
            <text key={d} x={i * bw + bw / 2} y={h + 16} textAnchor="middle" fontSize="11" fill="#64748b">
              {new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}
            </text>
          ) : null,
        )}
        <text x="4" y="12" fontSize="11" fill="#64748b">max {fmt(max)}</text>
      </svg>
    </figure>
  );
}

export default async function ActivityPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireStaff("activity.read", "/admin/activite");
  const params = await searchParams;
  const days = (PERIODS as readonly number[]).includes(Number(sp(params.j))) ? Number(sp(params.j)) : 30;
  const [rows, top] = await Promise.all([loadSeries(days), loadTop(days, 30)]);
  const dates = lastDays(days);

  const s = (keep: (m: string) => boolean) => daySeries(rows, days, keep);
  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
  const views = s((m) => m.startsWith("view:") && m !== "view:robots");
  const robots = s((m) => m === "view:robots");
  const logins = s((m) => m === "login");
  const api = s((m) => m === "api");
  const companies = s((m) => m === "org:company");
  const partners = s((m) => m === "org:partner");
  const waitlist = s((m) => m === "waitlist");
  const alerts = s((m) => m === "alert");
  const audit = s((m) => m === "audit");
  const security = s((m) => m === "security");
  const bugs = s((m) => m === "bug");
  const half = (a: number[]) => {
    const k = Math.floor(a.length / 2);
    const prev = sum(a.slice(0, k)), cur = sum(a.slice(k));
    return prev === 0 ? null : ((cur - prev) / prev) * 100;
  };

  const byArea = AREAS.map((a) => ({ area: a, total: sum(s((m) => m === `view:${a}`)) })).filter((r) => r.total > 0 || r.area !== "robots");
  const totalViews = sum(byArea.map((r) => r.total));
  const noData = rows.length === 0;

  return (
    <>
      <PageTitle
        title="Statistiques d'activité"
        description="Fréquentation de chaque espace de la plateforme et activité métier, jour par jour."
        help={
          <>
            Mesure d&apos;audience minimale : des compteurs par jour, par espace et par adresse (les identifiants sont masqués).
            Aucun cookie, aucune adresse IP, aucun identifiant de personne. Les robots sont comptés à part. Conservation : 13 mois.
          </>
        }
      />
      <Tabs current={String(days)} items={PERIODS.map((p) => ({ key: String(p), label: p === 365 ? "12 mois" : `${p} jours`, href: qs("/admin/activite", { j: p }) }))} />

      {noData && (
        <p className="mb-6 border-l-4 border-amber-500 bg-white px-4 py-3 text-sm text-slate-700">
          Aucune donnée pour cette période. Le comptage commence dès que la migration « site_activity » est appliquée et que le site reçoit des visites.
        </p>
      )}

      <StatStrip
        title="Fréquentation"
        subtitle={`${days} derniers jours, comparés à la première moitié de la période`}
        items={[
          { label: "Pages vues", value: fmt(sum(views)), series: views, delta: half(views), hint: "Personnes (hors robots)" },
          { label: "Connexions", value: fmt(sum(logins)), series: logins, delta: half(logins) },
          { label: "Appels d'API", value: fmt(sum(api)), series: api, bars: true, delta: half(api), hint: "API publique des clients" },
          { label: "Robots et moteurs", value: fmt(sum(robots)), series: robots, bars: true, hint: "Comptés à part, exclus des pages vues" },
        ]}
      />

      <Panel title="Pages vues par jour" description="Toutes les personnes, tous les espaces (hors robots). Survolez une barre pour la valeur exacte." id="daily">
        <DailyBars days={dates} values={views} label="Pages vues" />
      </Panel>

      <StatStrip
        title="Activité métier"
        subtitle="Ce que font les entreprises, les partenaires et la plateforme"
        items={[
          { label: "Entreprises inscrites", value: fmt(sum(companies)), series: companies, bars: true },
          { label: "Candidatures partenaires", value: fmt(sum(partners)), series: partners, bars: true },
          { label: "Liste d'attente", value: fmt(sum(waitlist)), series: waitlist, bars: true },
          { label: "Alertes levées", value: fmt(sum(alerts)), series: alerts, bars: true, hint: "Chez les clients" },
          { label: "Actions auditées", value: fmt(sum(audit)), series: audit, hint: "Dans les espaces clients" },
          { label: "Événements de sécurité", value: fmt(sum(security)), series: security, bars: true, tone: sum(security) > 0 ? "amber" : "slate" },
          { label: "Bugs signalés", value: fmt(sum(bugs)), series: bugs, bars: true },
        ]}
      />

      <div className="grid gap-8 xl:grid-cols-2">
        <div>
          <ListHeader title="Répartition par espace" />
          <Table caption="Pages vues par espace sur la période" head={["Espace", "Pages vues", "Part"]} empty={totalViews === 0}>
            {byArea.map((r) => (
              <tr key={r.area}>
                <Td className="font-medium">{AREA_LABELS[r.area]}</Td>
                <Td>{fmt(r.total)}</Td>
                <Td>
                  <span className="flex items-center gap-2">
                    <span aria-hidden className="h-2 w-28 bg-slate-100">
                      <span className="block h-2 bg-[#1a56cf]" style={{ width: `${totalViews ? (r.total / totalViews) * 100 : 0}%` }} />
                    </span>
                    {totalViews ? Math.round((r.total / totalViews) * 100) : 0} %
                  </span>
                </Td>
              </tr>
            ))}
          </Table>
        </div>
        <div>
          <ListHeader title="Pages les plus consultées" />
          <Table caption="Adresses les plus consultées sur la période (identifiants masqués par « : »)" head={["Adresse", "Espace", "Pages vues"]} empty={top.length === 0}>
            {top.map((t) => (
              <tr key={`${t.area}${t.route}`}>
                <Td mono>{t.route}</Td>
                <Td className="text-slate-600">{AREA_LABELS[t.area as ActivityArea] ?? t.area}</Td>
                <Td>{fmt(t.hits)}</Td>
              </tr>
            ))}
          </Table>
        </div>
      </div>
    </>
  );
}
