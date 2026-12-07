import Link from "next/link";
import type { ReactNode } from "react";

/** Briques d'interface de la console d'équipe (composants serveur, sobres, accessibles). */

export function PageTitle({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-heading text-2xl font-bold text-[#0d2556]">{title}</h1>
        {description && <p className="mt-1 max-w-3xl text-sm text-slate-600">{description}</p>}
      </div>
      {actions}
    </header>
  );
}

export function Panel({ title, children, id, actions }: { title: string; children: ReactNode; id?: string; actions?: ReactNode }) {
  const hid = id ? `${id}-title` : undefined;
  return (
    <section aria-labelledby={hid} className="mb-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 id={hid} className="font-heading text-lg font-semibold text-[#0d2556]">{title}</h2>
        {actions}
      </div>
      {children}
    </section>
  );
}

export function Stat({ label, value, hint, tone = "slate" }: { label: string; value: ReactNode; hint?: string; tone?: "slate" | "red" | "amber" | "green" | "blue" }) {
  const t = { slate: "text-[#0d2556]", red: "text-red-700", amber: "text-amber-700", green: "text-emerald-700", blue: "text-[#1a56cf]" }[tone];
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className={`mt-1 font-heading text-2xl font-bold ${t}`}>{value}</dd>
      {hint && <dd className="mt-0.5 text-xs text-slate-500">{hint}</dd>}
    </div>
  );
}

const PILL = {
  slate: "bg-slate-100 text-slate-700 ring-slate-200",
  red: "bg-red-50 text-red-800 ring-red-200",
  amber: "bg-amber-50 text-amber-900 ring-amber-200",
  green: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  blue: "bg-[#eef3fd] text-[#1a56cf] ring-[#1a56cf]/25",
} as const;
export type PillTone = keyof typeof PILL;

export function Pill({ tone = "slate", children }: { tone?: PillTone; children: ReactNode }) {
  return <span className={`inline-flex items-center whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${PILL[tone]}`}>{children}</span>;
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
    <div className="overflow-x-auto">
      <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
            {head.map((h) => (
              <th key={h} scope="col" className="px-2 py-2 font-medium">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">{children}</tbody>
      </table>
      {empty && <p className="px-2 py-6 text-center text-sm text-slate-500">Rien à afficher.</p>}
    </div>
  );
}

export function Td({ children, className = "", mono }: { children?: ReactNode; className?: string; mono?: boolean }) {
  return <td className={`px-2 py-2 align-top ${mono ? "font-mono text-xs" : ""} ${className}`}>{children}</td>;
}

/** Pagination par « page suivante » (on lit une ligne de plus pour savoir s'il y a une suite). */
export function Pager({ page, hasNext, href }: { page: number; hasNext: boolean; href: (p: number) => string }) {
  if (page === 1 && !hasNext) return null;
  return (
    <nav aria-label="Pagination" className="mt-4 flex items-center justify-between text-sm">
      {page > 1 ? <Link className="font-semibold text-[#1a56cf] underline-offset-4 hover:underline" href={href(page - 1)}>← Page précédente</Link> : <span />}
      <span className="text-slate-500">Page {page}</span>
      {hasNext ? <Link className="font-semibold text-[#1a56cf] underline-offset-4 hover:underline" href={href(page + 1)}>Page suivante →</Link> : <span />}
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
  "h-10 rounded-md border border-slate-300 bg-white px-3 text-sm focus-visible:border-[#1a56cf] focus-visible:outline-3 focus-visible:outline-[#1a56cf]/30";
export const labelCls = "mb-1 block text-sm font-medium text-slate-800";

export function sp(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v) ?? "";
}
