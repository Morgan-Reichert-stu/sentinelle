import Link from "next/link";
import type { ReactNode } from "react";

/** Briques d'interface de la console d'équipe (composants serveur, sobres, accessibles). */

export function PageTitle({ title, description, actions, help }: { title: string; description?: string; actions?: ReactNode; help?: ReactNode }) {
  return (
    <header className="mb-7 flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        <h1 className="font-heading text-[32px] font-bold leading-tight text-slate-900">{title}</h1>
        {description && <p className="mt-2 max-w-3xl text-[15px] leading-relaxed text-slate-600">{description}</p>}
        {help && <div className="mt-4 max-w-3xl border-l-4 border-[#1a56cf] bg-white px-4 py-3 text-sm leading-relaxed text-slate-700">{help}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

/** Carte de contenu : titre, phrase d'explication facultative, actions à droite. */
export function Panel({ title, children, id, actions, description, flush }: { title: string; children: ReactNode; id?: string; actions?: ReactNode; description?: string; flush?: boolean }) {
  const hid = id ? `${id}-title` : undefined;
  return (
    <section aria-labelledby={hid} className="mb-8 border border-slate-200 bg-white">
      <div className="flex flex-wrap items-start justify-between gap-3 px-6 pb-4 pt-5">
        <div>
          <h2 id={hid} className="font-heading text-lg font-bold text-slate-900">{title}</h2>
          {description && <p className="mt-1 text-sm leading-relaxed text-slate-600">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      <div className={flush ? "" : "px-6 pb-6"}>{children}</div>
    </section>
  );
}

/** Indicateur : libellé, valeur, précision ; tendance facultative (+12 % en vert, −3 % en rouge). */
export function Stat({ label, value, hint, tone = "slate", delta, icon }: { label: string; value: ReactNode; hint?: string; tone?: "slate" | "red" | "amber" | "green" | "blue"; delta?: number | null; icon?: ReactNode }) {
  const t = { slate: "text-[#0d2556]", red: "text-red-700", amber: "text-amber-700", green: "text-emerald-700", blue: "text-[#1a56cf]" }[tone];
  return (
    <div className="flex items-start gap-3 border border-slate-200 bg-white p-5">
      {icon && <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-slate-50 text-slate-500 ring-1 ring-slate-100">{icon}</span>}
      <div className="min-w-0">
        <dt className="text-xs font-medium text-slate-500">{label}</dt>
        <dd className={`mt-0.5 flex items-baseline gap-2 font-heading text-xl font-bold ${t}`}>
          {value}
          {delta != null && Number.isFinite(delta) && (
            <span className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${delta >= 0 ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
              {delta >= 0 ? "+" : "−"}{Math.abs(Math.round(delta))} %
            </span>
          )}
        </dd>
        {hint && <dd className="mt-0.5 text-xs text-slate-500">{hint}</dd>}
      </div>
    </div>
  );
}

/** Courbe miniature (série de valeurs, la plus ancienne d'abord). Décorative : la valeur est donnée en texte à côté. */
export function Sparkline({ values, bars }: { values: number[]; bars?: boolean }) {
  if (values.length < 2) return null;
  const w = 120, h = 32, max = Math.max(1, ...values);
  if (bars) {
    const bw = w / values.length;
    return (
      <svg aria-hidden width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="shrink-0">
        {values.map((v, i) => (
          <rect key={i} x={i * bw + 1} y={h - (v / max) * (h - 2) - 1} width={Math.max(1, bw - 2)} height={(v / max) * (h - 2) + 1} fill="#9db6ee" />
        ))}
      </svg>
    );
  }
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * w},${h - 2 - (v / max) * (h - 4)}`).join(" ");
  return (
    <svg aria-hidden width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="shrink-0">
      <polyline points={pts} fill="none" stroke="#1a56cf" strokeWidth="1.75" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

export type StripItem = {
  label: string;
  value: ReactNode;
  hint?: string;
  delta?: number | null;
  /** Texte de tendance en vert (« + 12 sur 7 jours ») ; prioritaire sur delta. */
  trend?: string | null;
  series?: number[];
  bars?: boolean;
  icon?: ReactNode;
  tone?: "slate" | "red" | "amber" | "green" | "blue";
};

/** Carte de statistiques : titre, date de mise à jour, indicateurs avec courbe miniature et tendance. */
export function StatStrip({ items, title, subtitle, actions }: { items: StripItem[]; title?: string; subtitle?: string; actions?: ReactNode }) {
  const tone = { slate: "text-slate-900", red: "text-red-700", amber: "text-amber-700", green: "text-emerald-700", blue: "text-[#1a56cf]" };
  return (
    <section aria-label={title ?? "Indicateurs"} className="mb-8 border border-slate-200 bg-white px-6 py-5">
      {(title || actions) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            {title && <h2 className="font-heading text-lg font-bold text-slate-900">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-sm text-slate-600">{subtitle}</p>}
          </div>
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
      )}
      <dl className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2 xl:grid-cols-4">
        {items.map((i) => (
          <div key={i.label}>
            <dt className="flex items-center gap-2 text-[15px] font-semibold text-slate-800">{i.icon}{i.label}</dt>
            <dd className="mt-1 flex items-end gap-3">
              <span className={`font-heading text-[34px] font-bold leading-none ${tone[i.tone ?? "slate"]}`}>{i.value}</span>
              {i.series && <Sparkline values={i.series} bars={i.bars} />}
            </dd>
            {(i.trend || (i.delta != null && Number.isFinite(i.delta))) && (
              <dd className="mt-2">
                {i.trend ? (
                  <span className="inline-block bg-emerald-50 px-2 py-0.5 text-sm text-emerald-800"><b>{i.trend.split(" ")[0]}</b> {i.trend.split(" ").slice(1).join(" ")}</span>
                ) : (
                  <span className={`inline-block px-2 py-0.5 text-sm font-semibold ${i.delta! >= 0 ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-800"}`}>
                    {i.delta! >= 0 ? "+" : "−"} {Math.abs(Math.round(i.delta!))} %
                  </span>
                )}
              </dd>
            )}
            {i.hint && <dd className="mt-1 text-xs text-slate-500">{i.hint}</dd>}
          </div>
        ))}
      </dl>
    </section>
  );
}

/** Titre de liste au-dessus d'un tableau (« 123 ENTREPRISES ») avec filtres et actions à droite. */
export function ListHeader({ title, children }: { title: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
      <h2 className="font-heading text-base font-bold uppercase tracking-wide text-slate-900">{title}</h2>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

/** Lien d'action secondaire ou principal, au format bouton. */
export function ButtonLink({ href, children, tone = "secondary" }: { href: string; children: ReactNode; tone?: "primary" | "secondary" }) {
  return (
    <Link
      href={href}
      className={`inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-medium ${tone === "primary" ? "bg-[#1a56cf] text-white hover:bg-[#1647ad]" : "border border-slate-300 bg-white text-slate-800 hover:bg-slate-50"}`}
    >
      {children}
    </Link>
  );
}

/** Élément d'un menu déroulant (Dropdown) : lien avec une ligne d'explication. */
export function MenuLink({ href, label, hint }: { href: string; label: string; hint?: string }) {
  return (
    <Link href={href} className="block px-3 py-2 hover:bg-slate-50">
      <span className="block font-medium text-slate-800">{label}</span>
      {hint && <span className="block text-xs text-slate-500">{hint}</span>}
    </Link>
  );
}

/** Onglets d'une page (liens), au style segmenté. */
export function Tabs({ items, current }: { items: { key: string; label: string; href: string; count?: number }[]; current: string }) {
  return (
    <nav aria-label="Onglets" className="mb-6 flex flex-wrap gap-1 border-b border-slate-200 text-[15px]">
      {items.map((i) => (
        <Link key={i.key} href={i.href} aria-current={i.key === current ? "page" : undefined}
          className={`-mb-px border-b-2 px-4 py-2.5 ${i.key === current ? "border-[#1a56cf] font-semibold text-[#1a56cf]" : "border-transparent text-slate-700 hover:bg-slate-100"}`}>
          {i.label}{i.count != null && <span className="ml-2 bg-slate-200 px-1.5 text-[11px] font-semibold text-slate-700">{i.count}</span>}
        </Link>
      ))}
    </nav>
  );
}

const PILL = {
  slate: "bg-slate-100 text-slate-700",
  red: "bg-red-50 text-red-800",
  amber: "bg-amber-50 text-amber-900",
  green: "bg-emerald-50 text-emerald-800",
  blue: "bg-[#e8eefc] text-[#1a3fa8]",
} as const;
export type PillTone = keyof typeof PILL;

export function Pill({ tone = "slate", children }: { tone?: PillTone; children: ReactNode }) {
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${PILL[tone]}`}>{children}</span>;
}

export const SEVERITY: Record<string, { label: string; tone: PillTone }> = {
  high: { label: "Élevée", tone: "red" },
  medium: { label: "Moyenne", tone: "amber" },
  low: { label: "Faible", tone: "slate" },
};

export function Severity({ value }: { value: string }) {
  const s = SEVERITY[value] ?? { label: value, tone: "slate" as const };
  return <Pill tone={s.tone}>{s.label}</Pill>;
}

export const SANCTION_TONE: Record<string, PillTone> = { warning: "amber", network_restricted: "amber", suspended: "red", banned: "red" };

export const KIND_LABELS: Record<string, string> = { company: "Entreprise", accountant: "Cabinet", insurer: "Assureur", bank: "Banque" };

/** Tableau accessible : légende (visible pour les lecteurs d'écran), en-têtes de colonnes. */
export function Table({ caption, head, children, empty }: { caption: string; head: string[]; children: ReactNode; empty?: boolean }) {
  return (
    <div className="overflow-x-auto border border-slate-200 bg-white">
      <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b-2 border-slate-900 bg-white text-[12px] uppercase tracking-wide text-slate-800">
            {head.map((h) => (
              <th key={h} scope="col" className="border-r border-slate-200 px-3 py-3 font-bold last:border-r-0">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 [&>tr:hover]:bg-[#f5f8ff] [&_td]:border-r [&_td]:border-slate-200 [&_td:last-child]:border-r-0">{children}</tbody>
      </table>
      {empty && <p className="px-3 py-8 text-center text-sm text-slate-400">Rien à afficher pour le moment.</p>}
    </div>
  );
}

export function Td({ children, className = "", mono }: { children?: ReactNode; className?: string; mono?: boolean }) {
  return <td className={`px-3 py-3 align-top ${mono ? "font-mono text-xs" : ""} ${className}`}>{children}</td>;
}

/** Pagination par « page suivante » (on lit une ligne de plus pour savoir s'il y a une suite). */
export function Pager({ page, hasNext, href }: { page: number; hasNext: boolean; href: (p: number) => string }) {
  if (page === 1 && !hasNext) return null;
  return (
    <nav aria-label="Pagination" className="mt-6 flex items-center justify-center gap-6 text-[15px]">
      {page > 1 ? <Link className="text-slate-800 hover:underline" href={href(page - 1)}>‹ Précédent</Link> : <span className="text-slate-400">‹ Précédent</span>}
      <span aria-current="page" className="grid h-8 w-8 place-items-center rounded-full bg-[#1a56cf] text-sm font-semibold text-white">{page}</span>
      {hasNext ? <Link className="text-slate-800 hover:underline" href={href(page + 1)}>Suivant ›</Link> : <span className="text-slate-400">Suivant ›</span>}
    </nav>
  );
}

/** Construit une adresse en gardant les filtres. */
export function qs(base: string, params: Record<string, string | number | undefined | null>) {
  const u = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== "") u.set(k, String(v));
  const s = u.toString();
  return s ? `${base}?${s}` : base;
}

export const inputCls =
  "h-10 rounded-full border border-slate-300 bg-white px-4 text-sm focus-visible:border-[#1a56cf] focus-visible:outline-3 focus-visible:outline-[#1a56cf]/20";
export const labelCls = "mb-1 block text-sm font-medium text-slate-800";

export function sp(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v) ?? "";
}
