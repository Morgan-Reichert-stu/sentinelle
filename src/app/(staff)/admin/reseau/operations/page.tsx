import Link from "next/link";
import { requireStaff } from "@/core/staff/staff";
import { can } from "@/core/staff/permissions";
import { staffDb, fmtDate, isUuid, maskEmail, pageOf, PAGE_SIZE } from "@/core/staff/db";
import { CHANGED_BY_LABELS, levelHistory, mergePreview, orgLite, tableLabel, type OrgLite } from "@/core/staff/network-ops";
import { LEVELS } from "@/core/network/levels";
import { PageTitle, Panel, Table, Td, Pill, Pager, Tabs, ListHeader, qs, sp, inputCls, labelCls, KIND_LABELS } from "../../_ui/ui";
import { StaffForm } from "../../_ui/staff-form";
import { mergeOrganizations, transferOrganization } from "../../_actions/ops";

export const metadata = { title: "Doublons et transferts" };

type Tab = "fusion" | "transfert" | "niveaux";
type SearchRow = { id: string; name: string; siren: string | null; kind: string; certification_level: number; members: number; created_at: string };

const ROLE_LABELS: Record<string, string> = { owner: "Dirigeant", admin: "Administrateur", manager: "Responsable", accountant: "Comptable", employee: "Salarié", viewer: "Lecture seule" };
const BASE = "/admin/reseau/operations";

async function searchOrgs(q: string): Promise<SearchRow[]> {
  if (q.length < 2) return [];
  const { data } = await staffDb().rpc("staff_org_overview", { p_search: q, p_level: null, p_kind: null, p_sanctioned: null, p_limit: 10, p_offset: 0 });
  return (data ?? []) as SearchRow[];
}

function LevelPill({ level }: { level: number | null }) {
  if (level == null) return <span className="text-slate-400">—</span>;
  return <Pill tone={level >= 3 ? "green" : level >= 1 ? "blue" : "slate"}>{LEVELS[level]?.short ?? level}</Pill>;
}

/** Formulaire de recherche d'une fiche (GET), qui garde les autres paramètres. */
function OrgSearch({ name, label, value, keep }: { name: string; label: string; value: string; keep: Record<string, string> }) {
  return (
    <form role="search" aria-label={label} className="flex flex-wrap items-end gap-2">
      <input type="hidden" name="tab" value={keep.tab} />
      {Object.entries(keep).filter(([k, v]) => k !== "tab" && v).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <div>
        <label htmlFor={`f-${name}`} className={labelCls}>{label}</label>
        <input id={`f-${name}`} name={name} defaultValue={value} placeholder="Nom ou SIREN" className={`${inputCls} w-72`} />
      </div>
      <button className="h-10 rounded-full border border-slate-300 bg-white px-4 text-sm font-medium hover:bg-slate-50 focus-visible:outline-3 focus-visible:outline-[#1a56cf]">Chercher</button>
    </form>
  );
}

function Results({ rows, pick, caption }: { rows: SearchRow[]; pick: (id: string) => string; caption: string }) {
  if (!rows.length) return null;
  return (
    <ul aria-label={caption} className="mt-3 divide-y divide-slate-200 border border-slate-200 text-sm">
      {rows.map((o) => (
        <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
          <span>
            <strong>{o.name}</strong> <span className="font-mono text-xs text-slate-500">{o.siren ?? "sans SIREN"}</span>{" "}
            <span className="text-xs text-slate-500">· {KIND_LABELS[o.kind] ?? o.kind} · {o.members} membre(s) · créée le {fmtDate(o.created_at)}</span>
          </span>
          <Link href={pick(o.id)} className="font-semibold text-[#1a56cf] hover:underline">Choisir<span className="sr-only"> {o.name}</span></Link>
        </li>
      ))}
    </ul>
  );
}

function OrgCard({ title, org, tone }: { title: string; org: OrgLite; tone: "green" | "amber" }) {
  return (
    <div className={`border-l-4 ${tone === "green" ? "border-emerald-600" : "border-amber-500"} bg-white p-4`}>
      <p className="text-xs font-bold uppercase tracking-wide text-slate-500">{title}</p>
      <p className="mt-1 font-heading text-lg font-bold text-slate-900"><Link className="hover:underline" href={`/admin/entreprises/${org.id}`}>{org.name}</Link></p>
      <dl className="mt-2 grid grid-cols-[7rem_1fr] gap-y-1 text-sm">
        <dt className="text-slate-500">SIREN</dt><dd className="font-mono">{org.siren ?? "—"}</dd>
        <dt className="text-slate-500">Type</dt><dd>{KIND_LABELS[org.kind] ?? org.kind}</dd>
        <dt className="text-slate-500">Niveau</dt><dd><LevelPill level={org.certification_level} /></dd>
        <dt className="text-slate-500">Créée le</dt><dd>{fmtDate(org.created_at)}</dd>
      </dl>
    </div>
  );
}

export default async function OperationsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const staff = await requireStaff("orgs.merge", BASE);
  const params = await searchParams;
  const tab: Tab = (["fusion", "transfert", "niveaux"] as const).find((t) => t === sp(params.tab)) ?? "fusion";

  return (
    <>
      <p className="mb-2 text-sm"><Link href="/admin/reseau" className="text-[#1a56cf] hover:underline">← Réseau</Link></p>
      <PageTitle
        title="Doublons et transferts"
        description="Opérations lourdes sur les fiches du réseau. Chacune demande un nouveau code de double authentification et est inscrite au journal de l'équipe et au journal d'audit de l'entreprise."
        help={<>Avant une fusion ou un transfert, vérifiez la demande hors de Sentinelle (registre, rappel du dirigeant sur un numéro connu). En cas de doute, ne faites rien : une fusion ne se défait pas.</>}
      />
      <Tabs
        current={tab}
        items={[
          { key: "fusion", label: "Fusionner des doublons", href: qs(BASE, { tab: "fusion" }) },
          ...(can(staff.role, "orgs.transfer") ? [{ key: "transfert", label: "Transférer un espace", href: qs(BASE, { tab: "transfert" }) }] : []),
          { key: "niveaux", label: "Historique des niveaux", href: qs(BASE, { tab: "niveaux" }) },
        ]}
      />
      {tab === "fusion" && <MergeTab params={params} />}
      {tab === "transfert" && can(staff.role, "orgs.transfer") && <TransferTab params={params} />}
      {tab === "niveaux" && <HistoryTab params={params} />}
    </>
  );
}

async function MergeTab({ params }: { params: Record<string, string | string[] | undefined> }) {
  const kq = sp(params.kq).slice(0, 100);
  const mq = sp(params.mq).slice(0, 100);
  const keptId = isUuid(sp(params.kept)) ? sp(params.kept) : "";
  const mergedId = isUuid(sp(params.merged)) ? sp(params.merged) : "";
  const keep = { tab: "fusion", kq, mq, kept: keptId, merged: mergedId };
  const href = (over: Record<string, string>) => qs(BASE, { ...keep, ...over });

  const [kResults, mResults, kept, merged, recent] = await Promise.all([
    keptId ? Promise.resolve([]) : searchOrgs(kq),
    mergedId ? Promise.resolve([]) : searchOrgs(mq),
    keptId ? orgLite(keptId) : Promise.resolve(null),
    mergedId ? orgLite(mergedId) : Promise.resolve(null),
    staffDb().from("org_merges").select("id, kept_id, merged_id, at, reason, summary").order("at", { ascending: false }).limit(10),
  ]);
  const preview = kept && merged && keptId !== mergedId ? await mergePreview(mergedId) : null;
  const total = preview?.rows.reduce((a, r) => a + r.row_count, 0) ?? 0;

  return (
    <>
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="1. Fiche gardée" id="kept" description="Elle conserve son nom, son niveau, sa page publique et son adresse.">
          {kept ? (
            <>
              <OrgCard title="Fiche gardée" org={kept} tone="green" />
              <p className="mt-2 text-sm"><Link className="text-[#1a56cf] hover:underline" href={href({ kept: "" })}>Changer de fiche gardée</Link></p>
            </>
          ) : (
            <>
              <OrgSearch name="kq" label="Rechercher la fiche gardée" value={kq} keep={keep} />
              <Results rows={kResults} pick={(id) => href({ kept: id })} caption="Résultats pour la fiche gardée" />
              {kq.length >= 2 && !kResults.length && <p className="mt-3 text-sm text-slate-500">Aucune fiche trouvée.</p>}
            </>
          )}
        </Panel>
        <Panel title="2. Fiche absorbée" id="merged" description="Ses données passent dans la fiche gardée, puis elle est supprimée.">
          {merged ? (
            <>
              <OrgCard title="Fiche absorbée" org={merged} tone="amber" />
              <p className="mt-2 text-sm"><Link className="text-[#1a56cf] hover:underline" href={href({ merged: "" })}>Changer de fiche absorbée</Link></p>
            </>
          ) : (
            <>
              <OrgSearch name="mq" label="Rechercher la fiche absorbée" value={mq} keep={keep} />
              <Results rows={mResults} pick={(id) => href({ merged: id })} caption="Résultats pour la fiche absorbée" />
              {mq.length >= 2 && !mResults.length && <p className="mt-3 text-sm text-slate-500">Aucune fiche trouvée.</p>}
            </>
          )}
        </Panel>
      </div>

      {kept && merged && keptId === mergedId && <p role="alert" className="mb-8 text-sm text-red-700">Choisissez deux fiches différentes.</p>}
      {kept && merged && kept.kind !== merged.kind && <p role="alert" className="mb-8 text-sm text-red-700">Les deux fiches ne sont pas du même type : la fusion sera refusée.</p>}

      {preview && (
        <Panel title="3. Aperçu et confirmation" id="preview" description={`${total} ligne(s) de « ${merged!.name} » seront reprises par « ${kept!.name} ».`}>
          {preview.error && <p role="alert" className="mb-3 text-sm text-red-700">Aperçu impossible : {preview.error}</p>}
          <Table caption="Ce qui sera déplacé, par type de donnée" head={["Donnée", "Colonne", "Lignes"]} empty={!preview.rows.length}>
            {preview.rows.map((r) => (
              <tr key={`${r.table_name}.${r.column_name}`}>
                <Td>{tableLabel(r.table_name)}</Td>
                <Td mono>{r.table_name.replace(/^public\./, "")}.{r.column_name}</Td>
                <Td>{r.row_count}</Td>
              </tr>
            ))}
          </Table>
          <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-slate-700">
            <li>Un membre présent dans les deux fiches (même compte ou même adresse) est gardé une seule fois, avec son rôle dans la fiche gardée.</li>
            <li>Réglages en double (règles, connecteurs, canaux, routage) : la version de la fiche gardée l&apos;emporte.</li>
            <li>Les liens entre les deux fiches (client ⇄ fournisseur, portefeuille) sont supprimés.</li>
            <li>La fiche gardée récupère le SIREN, la TVA et les domaines qui lui manquent ; son niveau ne change pas (recalcul à la prochaine preuve).</li>
            <li>Si une donnée ne peut pas être réunie (ex. deux factures avec le même numéro), <strong>rien n&apos;est modifié</strong>.</li>
          </ul>
          <StaffForm action={mergeOrganizations} submit="Fusionner les deux fiches" tone="danger" className="mt-5" confirm={`Fusionner « ${merged!.name} » dans « ${kept!.name} » ? Cette opération ne se défait pas.`}>
            <input type="hidden" name="kept" value={keptId} />
            <input type="hidden" name="merged" value={mergedId} />
            <label htmlFor="merge-reason" className={labelCls}>Motif (preuve du doublon)</label>
            <textarea id="merge-reason" name="reason" required minLength={10} maxLength={1000} rows={3} className={`${inputCls} h-auto w-full rounded-2xl py-2`} />
            <label htmlFor="merge-confirm" className={`${labelCls} mt-3`}>Recopiez le nom de la fiche absorbée : <span className="font-mono">{merged!.name}</span></label>
            <input id="merge-confirm" name="confirm_name" required autoComplete="off" className={`${inputCls} w-80`} />
          </StaffForm>
        </Panel>
      )}

      <Panel title="Dernières fusions" id="merges">
        <Table caption="Dix dernières fusions" head={["Date", "Fiche gardée", "Fiche absorbée", "Motif"]} empty={!recent.data?.length}>
          {((recent.data ?? []) as { id: string; kept_id: string; merged_id: string; at: string; reason: string | null; summary: { merged?: { name?: string; siren?: string | null }; kept?: { name?: string } } }[]).map((r) => (
            <tr key={r.id}>
              <Td className="whitespace-nowrap">{fmtDate(r.at)}</Td>
              <Td><Link className="text-[#1a56cf] hover:underline" href={`/admin/entreprises/${r.kept_id}`}>{r.summary?.kept?.name ?? r.kept_id}</Link></Td>
              <Td>{r.summary?.merged?.name ?? "—"} <span className="font-mono text-xs text-slate-500">{r.summary?.merged?.siren ?? ""}</span></Td>
              <Td className="max-w-md">{r.reason ?? "—"}</Td>
            </tr>
          ))}
        </Table>
      </Panel>
    </>
  );
}

async function TransferTab({ params }: { params: Record<string, string | string[] | undefined> }) {
  const tq = sp(params.tq).slice(0, 100);
  const orgId = isUuid(sp(params.org)) ? sp(params.org) : "";
  const keep = { tab: "transfert", tq, org: orgId };
  const db = staffDb();
  const [results, org, members, recent] = await Promise.all([
    orgId ? Promise.resolve([]) : searchOrgs(tq),
    orgId ? orgLite(orgId) : Promise.resolve(null),
    orgId
      ? db.from("organization_members").select("id, user_id, full_name, email, role, is_active").eq("organization_id", orgId).eq("is_active", true).not("user_id", "is", null).order("created_at").limit(200)
      : Promise.resolve({ data: [] }),
    db.from("org_transfers").select("id, organization_id, at, reason").order("at", { ascending: false }).limit(10),
  ]);
  const list = (members.data ?? []) as { id: string; user_id: string; full_name: string; email: string; role: string }[];
  const owners = list.filter((m) => m.role === "owner");
  const recentRows = (recent.data ?? []) as { id: string; organization_id: string; at: string; reason: string }[];
  const names = new Map<string, string>();
  if (recentRows.length) {
    const { data } = await db.from("organizations").select("id, name").in("id", [...new Set(recentRows.map((r) => r.organization_id))]);
    for (const o of (data ?? []) as { id: string; name: string }[]) names.set(o.id, o.name);
  }

  return (
    <>
      <Panel title="Espace à transférer" id="transfer-org" description="Cas typiques : départ du dirigeant, cession de l'entreprise, compte du dirigeant perdu. Vérifiez la demande au registre (dirigeant actuel) avant d'agir.">
        {org ? (
          <>
            <OrgCard title="Espace" org={org} tone="green" />
            <p className="mt-2 text-sm"><Link className="text-[#1a56cf] hover:underline" href={qs(BASE, { tab: "transfert", tq })}>Choisir un autre espace</Link></p>
          </>
        ) : (
          <>
            <OrgSearch name="tq" label="Rechercher l'entreprise" value={tq} keep={keep} />
            <Results rows={results} pick={(id) => qs(BASE, { tab: "transfert", tq, org: id })} caption="Entreprises trouvées" />
            {tq.length >= 2 && !results.length && <p className="mt-3 text-sm text-slate-500">Aucune fiche trouvée.</p>}
          </>
        )}
      </Panel>

      {org && (
        <Panel title="Nouveau dirigeant de l'espace" id="transfer-form" description={`Dirigeant(s) actuel(s) : ${owners.map((o) => o.full_name).join(", ") || "aucun"}. Seuls les membres actifs disposant d'un compte peuvent être choisis.`}>
          {list.length === 0 ? (
            <p className="text-sm text-slate-600">Aucun membre actif avec un compte : la personne doit d&apos;abord être invitée par l&apos;entreprise et se connecter une fois.</p>
          ) : (
            <StaffForm action={transferOrganization} submit="Transférer la propriété" tone="danger" confirm={`Transférer la propriété de « ${org.name} » ?`}>
              <input type="hidden" name="organization_id" value={org.id} />
              <fieldset>
                <legend className={labelCls}>Membre qui devient dirigeant</legend>
                <ul className="divide-y divide-slate-200 border border-slate-200">
                  {list.map((m) => (
                    <li key={m.id}>
                      <label className="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm hover:bg-slate-50">
                        <input type="radio" name="member_id" value={m.id} required disabled={m.role === "owner"} />
                        <span className="flex-1">{m.full_name} <span className="font-mono text-xs text-slate-500">{maskEmail(m.email)}</span></span>
                        <Pill tone={m.role === "owner" ? "green" : "slate"}>{ROLE_LABELS[m.role] ?? m.role}</Pill>
                      </label>
                    </li>
                  ))}
                </ul>
              </fieldset>
              <label className="mt-3 flex items-center gap-2 text-sm">
                <input type="checkbox" name="demote" value="1" defaultChecked /> Les dirigeants actuels deviennent administrateurs
              </label>
              <label htmlFor="transfer-reason" className={`${labelCls} mt-3`}>Motif et vérification faite</label>
              <textarea id="transfer-reason" name="reason" required minLength={10} maxLength={1000} rows={3} className={`${inputCls} h-auto w-full rounded-2xl py-2`} placeholder="Ex. : cession au 01/12, nouveau dirigeant inscrit au RNE, rappel au numéro du registre." />
            </StaffForm>
          )}
        </Panel>
      )}

      <Panel title="Derniers transferts" id="transfers">
        <Table caption="Dix derniers transferts de propriété" head={["Date", "Entreprise", "Motif"]} empty={!recentRows.length}>
          {recentRows.map((r) => (
            <tr key={r.id}>
              <Td className="whitespace-nowrap">{fmtDate(r.at)}</Td>
              <Td><Link className="text-[#1a56cf] hover:underline" href={`/admin/entreprises/${r.organization_id}`}>{names.get(r.organization_id) ?? "Fiche supprimée"}</Link></Td>
              <Td className="max-w-lg">{r.reason}</Td>
            </tr>
          ))}
        </Table>
      </Panel>
    </>
  );
}

async function HistoryTab({ params }: { params: Record<string, string | string[] | undefined> }) {
  const orgId = isUuid(sp(params.org)) ? sp(params.org) : "";
  const hq = sp(params.hq).slice(0, 100);
  const page = pageOf(params.p);
  const from = (page - 1) * PAGE_SIZE;
  const [{ rows, error }, org, results] = await Promise.all([
    levelHistory({ orgId: orgId || null, from, to: from + PAGE_SIZE }),
    orgId ? orgLite(orgId) : Promise.resolve(null),
    orgId ? Promise.resolve([]) : searchOrgs(hq),
  ]);
  const hasNext = rows.length > PAGE_SIZE;
  const href = (p: number) => qs(BASE, { tab: "niveaux", org: orgId, p });

  return (
    <Panel title="Historique des niveaux de certification" id="levels" description="Chaque changement de niveau, avec son origine : utilisateur (preuve apportée), équipe Sentinelle ou recalcul automatique.">
      <div className="mb-4">
        {org ? (
          <p className="text-sm">
            Filtré sur <strong>{org.name}</strong>. <Link className="text-[#1a56cf] hover:underline" href={qs(BASE, { tab: "niveaux" })}>Voir toutes les entreprises</Link>
          </p>
        ) : (
          <>
            <OrgSearch name="hq" label="Filtrer par entreprise" value={hq} keep={{ tab: "niveaux" }} />
            <Results rows={results} pick={(id) => qs(BASE, { tab: "niveaux", org: id })} caption="Entreprises trouvées" />
          </>
        )}
      </div>
      {error && <p role="alert" className="mb-3 text-sm text-red-700">Lecture impossible : {error}</p>}
      <ListHeader title={`${Math.min(rows.length, PAGE_SIZE)} changement(s) sur cette page`} />
      <Table caption="Changements de niveau, du plus récent au plus ancien" head={["Date", "Entreprise", "Avant", "Après", "Origine", "Motif"]} empty={!rows.length}>
        {rows.slice(0, PAGE_SIZE).map((r) => (
          <tr key={r.id}>
            <Td className="whitespace-nowrap">{fmtDate(r.changed_at)}</Td>
            <Td><Link className="text-[#1a56cf] hover:underline" href={`/admin/entreprises/${r.organization_id}`}>{r.org_name}</Link></Td>
            <Td><LevelPill level={r.from_level} /></Td>
            <Td>
              <span className="inline-flex items-center gap-1">
                <LevelPill level={r.to_level} />
                {r.from_level != null && r.to_level < r.from_level && <span className="text-xs font-semibold text-red-700">baisse</span>}
              </span>
            </Td>
            <Td>{CHANGED_BY_LABELS[r.changed_by_kind] ?? r.changed_by_kind}</Td>
            <Td className="max-w-md text-slate-700">{r.reason ?? "—"}</Td>
          </tr>
        ))}
      </Table>
      <Pager page={page} hasNext={hasNext} href={href} />
    </Panel>
  );
}
