import Link from "next/link";
import { requireStaff } from "@/core/staff/staff";
import { can } from "@/core/staff/permissions";
import { staffDb, fmtDate, pageOf, PAGE_SIZE } from "@/core/staff/db";
import { BOT_RULES, ruleLabel } from "@/core/moderation/bots";
import { listTemplates } from "@/core/moderation/templates";
import { reportsForFlags, orgNames, REASON_LABELS, TARGET_LABELS } from "@/core/moderation/community";
import { PageTitle, Panel, Pill, Severity, Pager, ButtonLink, qs, sp, inputCls, labelCls } from "../_ui/ui";
import { StaffForm } from "../_ui/staff-form";
import { TemplatePicker } from "../_ui/moderation-template-picker";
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
  const severity = ["high", "medium", "low"].includes(sp(params.severity)) ? sp(params.severity) : "";
  const db = staffDb();
  // Tri par gravité : on lit chaque gravité dans l'ordre (petites requêtes indexées), puis on pagine
  let query = db
    .from("moderation_flags")
    .select("id, organization_id, source, rule, severity, title, detail, created_at, resolution, resolved_at, organizations(name)")
    .eq("status", status);
  if (severity) query = query.eq("severity", severity);
  const { data } = await query.order("created_at", { ascending: false }).range(0, Math.min(page * PAGE_SIZE, 1000));
  const sorted = ((data ?? []) as unknown as Flag[]).sort((a, b) => (RANK[a.severity] ?? 3) - (RANK[b.severity] ?? 3));
  const rows = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const hasNext = sorted.length > page * PAGE_SIZE;
  const manage = can(staff.role, "moderation.manage") && status === "open";
  // Signalements de la communauté rattachés aux signalements affichés, et modèles de décisions
  const [community, decisions] = await Promise.all([
    reportsForFlags(rows.filter((f) => f.rule.startsWith("user.community.")).map((f) => f.id)),
    manage ? listTemplates("decision") : Promise.resolve([]),
  ]);
  const reporters = await orgNames([...community.values()].flat().map((r) => r.reporter_org_id));

  return (
    <>
      <PageTitle
        title="Modération"
        description="Signalements des robots, de l'équipe et des utilisateurs, du plus grave au moins grave. Un robot ne recrée jamais un signalement déjà ouvert : il en met le détail à jour."
        actions={
          <>
            <ButtonLink href="/admin/appels">Appels des sanctions</ButtonLink>
            <ButtonLink href="/admin/moderation/regles">Modèles et escalade</ButtonLink>
            {can(staff.role, "bots.run") && <StaffForm action={runBotsNow} submit="Lancer les robots maintenant" tone="secondary" />}
          </>
        }
      />

      <nav aria-label="Statut des signalements" className="mb-4 flex gap-2 text-sm">
        {[["open", "Ouverts"], ["resolved", "Traités"], ["dismissed", "Écartés"]].map(([k, l]) => (
          <Link key={k} href={qs("/admin/moderation", { status: k, severity })} aria-current={status === k ? "page" : undefined}
            className={`rounded-md px-3 py-1.5 ${status === k ? "bg-[#0d2556] font-semibold text-white" : "bg-white text-[#0d2556] ring-1 ring-slate-200 hover:bg-slate-50"}`}>{l}</Link>
        ))}
      </nav>
      <nav aria-label="Filtrer par gravité" className="mb-4 flex flex-wrap gap-2 text-sm">
        {[["", "Toutes gravités"], ["high", "Élevée"], ["medium", "Moyenne"], ["low", "Faible"]].map(([k, l]) => (
          <Link key={k || "all"} href={qs("/admin/moderation", { status, severity: k })} aria-current={severity === k ? "page" : undefined}
            className={`rounded-full px-3 py-1 ${severity === k ? "bg-[#e8eefc] font-semibold text-[#1a3fa8]" : "text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"}`}>{l}</Link>
        ))}
      </nav>

      <section aria-label="File des signalements" className="space-y-3">
        {rows.length === 0 && <p className="border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">Aucun signalement.</p>}
        {rows.map((f) => (
          <article key={f.id} aria-labelledby={`f-${f.id}`} className="border border-slate-200 bg-white p-4 shadow-sm">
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
            {(community.get(f.id) ?? []).length > 0 && (
              <details className="mt-2 text-sm">
                <summary className="cursor-pointer font-medium text-[#1a56cf] hover:underline">Signalements de la communauté ({community.get(f.id)!.length}{community.get(f.id)!.length >= 10 ? " derniers" : ""})</summary>
                <ul className="mt-2 space-y-2 border-l-2 border-slate-200 pl-3">
                  {community.get(f.id)!.map((r) => (
                    <li key={r.id}>
                      <span className="text-xs text-slate-500">
                        {fmtDate(r.created_at)} · {TARGET_LABELS[r.target_type] ?? r.target_type} · {REASON_LABELS[r.reason] ?? r.reason} ·{" "}
                        {r.reporter_org_id ? <>par <Link className="text-[#1a56cf] hover:underline" href={`/admin/entreprises/${r.reporter_org_id}`}>{reporters.get(r.reporter_org_id) ?? "un membre"}</Link></> : r.reporter_user_id ? "par une personne connectée" : "visiteur anonyme"}
                      </span>
                      {r.details && <p className="whitespace-pre-line text-slate-700">{r.details}</p>}
                    </li>
                  ))}
                </ul>
                <p className="mt-1 text-xs text-slate-500">L&apos;auteur d&apos;un signalement n&apos;est jamais communiqué à l&apos;entreprise signalée.</p>
              </details>
            )}
            {manage && (
              <div className="mt-3 flex flex-wrap items-start gap-4 border-t border-slate-100 pt-3">
                <StaffForm action={resolveFlag} submit="Traiter">
                  <input type="hidden" name="id" value={f.id} />
                  <input type="hidden" name="decision" value="resolved" />
                  <TemplatePicker templates={decisions} targetId={`note-${f.id}`} label="Modèle de décision" />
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
