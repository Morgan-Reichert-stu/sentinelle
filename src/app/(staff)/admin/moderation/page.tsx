import Link from "next/link";
import { requireStaff } from "@/core/staff/staff";
import { can } from "@/core/staff/permissions";
import { staffDb, fmtDate, pageOf, PAGE_SIZE } from "@/core/staff/db";
import { BOT_RULES, ruleLabel } from "@/core/moderation/bots";
import { PageTitle, Panel, Pill, Severity, Pager, qs, sp, inputCls, labelCls } from "../_ui/ui";
import { StaffForm } from "../_ui/staff-form";
import { createFlag, resolveFlag, runBotsNow } from "../_actions/moderation";

export const metadata = { title: "Modération" };

const SOURCE: Record<string, string> = { bot: "Robot", staff: "Équipe", user: "Utilisateur" };
const RANK: Record<string, number> = { high: 0, medium: 1, low: 2 };

type Flag = { id: string; organization_id: string | null; source: string; rule: string; severity: string; title: string; detail: Record<string, unknown>; created_at: string; organizations: { name: string } | null };

function detailText(d: Record<string, unknown>) {
  return Object.entries(d ?? {})
    .filter(([k, v]) => v !== null && k !== "list")
    .map(([k, v]) => `${k} : ${typeof v === "object" ? JSON.stringify(v) : String(v)}`)
    .join(" · ");
}

export default async function ModerationPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const staff = await requireStaff("moderation.read", "/admin/moderation");
  const params = await searchParams;
  const page = pageOf(params.p);
  const status = ["open", "resolved", "dismissed"].includes(sp(params.status)) ? sp(params.status) : "open";
  const db = staffDb();
  // Tri par gravité : on lit chaque gravité dans l'ordre (petites requêtes indexées), puis on pagine
  const { data } = await db
    .from("moderation_flags")
    .select("id, organization_id, source, rule, severity, title, detail, created_at, resolution, resolved_at, organizations(name)")
    .eq("status", status)
    .order("created_at", { ascending: false })
    .range(0, Math.min(page * PAGE_SIZE, 1000));
  const sorted = ((data ?? []) as unknown as Flag[]).sort((a, b) => (RANK[a.severity] ?? 3) - (RANK[b.severity] ?? 3));
  const rows = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const hasNext = sorted.length > page * PAGE_SIZE;
  const manage = can(staff.role, "moderation.manage") && status === "open";

  return (
    <>
      <PageTitle
        title="Modération"
        description="Signalements des robots, de l'équipe et des utilisateurs, du plus grave au moins grave. Un robot ne recrée jamais un signalement déjà ouvert : il en met le détail à jour."
        actions={can(staff.role, "bots.run") ? <StaffForm action={runBotsNow} submit="Lancer les robots maintenant" tone="secondary" /> : null}
      />

      <nav aria-label="Statut des signalements" className="mb-4 flex gap-2 text-sm">
        {[["open", "Ouverts"], ["resolved", "Traités"], ["dismissed", "Écartés"]].map(([k, l]) => (
          <Link key={k} href={qs("/admin/moderation", { status: k })} aria-current={status === k ? "page" : undefined}
            className={`rounded-md px-3 py-1.5 ${status === k ? "bg-[#0d2556] font-semibold text-white" : "bg-white text-[#0d2556] ring-1 ring-slate-200 hover:bg-slate-50"}`}>{l}</Link>
        ))}
      </nav>

      <section aria-label="File des signalements" className="space-y-3">
        {rows.length === 0 && <p className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">Aucun signalement.</p>}
        {rows.map((f) => (
          <article key={f.id} aria-labelledby={`f-${f.id}`} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center gap-2">
              <Severity value={f.severity} />
              <Pill>{SOURCE[f.source] ?? f.source}</Pill>
              <h2 id={`f-${f.id}`} className="font-semibold text-[#0d2556]">{f.title}</h2>
              <span className="text-xs text-slate-500">{ruleLabel(f.rule)} · {fmtDate(f.created_at)}</span>
            </div>
            <p className="mt-1 text-sm">
              {f.organization_id ? (
                <>Entreprise : <Link className="font-medium text-[#1a56cf] hover:underline" href={`/admin/entreprises/${f.organization_id}`}>{f.organizations?.name ?? f.organization_id}</Link></>
              ) : (
                <Pill>Signalement global</Pill>
              )}
            </p>
            {Object.keys(f.detail ?? {}).length > 0 && <p className="mt-1 break-words font-mono text-xs text-slate-600">{detailText(f.detail)}</p>}
            {manage && (
              <div className="mt-3 flex flex-wrap items-start gap-4 border-t border-slate-100 pt-3">
                <StaffForm action={resolveFlag} submit="Traiter">
                  <input type="hidden" name="id" value={f.id} />
                  <input type="hidden" name="decision" value="resolved" />
                  <label htmlFor={`note-${f.id}`} className="sr-only">Ce qui a été fait</label>
                  <input id={`note-${f.id}`} name="note" required minLength={3} placeholder="Ce qui a été fait" className={`${inputCls} w-72`} />
                </StaffForm>
                <StaffForm action={resolveFlag} submit="Écarter" tone="secondary">
                  <input type="hidden" name="id" value={f.id} />
                  <input type="hidden" name="decision" value="dismissed" />
                  <label htmlFor={`why-${f.id}`} className="sr-only">Raison (facultatif)</label>
                  <input id={`why-${f.id}`} name="note" placeholder="Raison (facultatif)" className={`${inputCls} w-56`} />
                </StaffForm>
                {f.organization_id && (
                  <Link href={`/admin/entreprises/${f.organization_id}#sanctions`} className="mt-3 inline-flex min-h-10 items-center rounded-md border border-red-300 px-4 text-sm font-semibold text-red-800 hover:bg-red-50 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#1a56cf]">
                    Sanctionner l&apos;entreprise
                  </Link>
                )}
              </div>
            )}
          </article>
        ))}
      </section>
      <Pager page={page} hasNext={hasNext} href={(p) => qs("/admin/moderation", { status, p })} />

      {can(staff.role, "flags.create") && (
        <Panel title="Créer un signalement manuel" id="manual">
          <StaffForm action={createFlag} submit="Créer le signalement">
            <div className="flex flex-wrap gap-3">
              <div>
                <label htmlFor="organization_id" className={labelCls}>Identifiant de l&apos;entreprise (facultatif)</label>
                <input id="organization_id" name="organization_id" className={`${inputCls} w-96 font-mono`} placeholder="00000000-0000-0000-0000-000000000000" />
              </div>
              <div>
                <label htmlFor="severity" className={labelCls}>Gravité</label>
                <select id="severity" name="severity" className={inputCls} defaultValue="medium">
                  <option value="high">Élevée</option>
                  <option value="medium">Moyenne</option>
                  <option value="low">Faible</option>
                </select>
              </div>
            </div>
            <label htmlFor="title" className={`${labelCls} mt-3`}>Titre</label>
            <input id="title" name="title" required minLength={3} maxLength={200} className={`${inputCls} w-full`} />
            <label htmlFor="detail" className={`${labelCls} mt-3`}>Détail (facultatif, sans donnée personnelle)</label>
            <textarea id="detail" name="detail" rows={3} maxLength={2000} className={`${inputCls} h-auto w-full py-2`} />
          </StaffForm>
        </Panel>
      )}

      <Panel title="Règles des robots" id="rules">
        <ul className="space-y-1 text-sm">
          {BOT_RULES.map((r) => (
            <li key={r.rule}><strong>{r.label}</strong> <span className="font-mono text-xs text-slate-500">({r.rule})</span> — {r.detail}</li>
          ))}
        </ul>
      </Panel>
    </>
  );
}
