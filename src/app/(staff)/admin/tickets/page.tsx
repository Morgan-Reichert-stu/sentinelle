import Link from "next/link";
import { requireStaff, staffLimited } from "@/core/staff/staff";
import { can } from "@/core/staff/permissions";
import { staffDb, fmtDate, pageOf, PAGE_SIZE, nowMs } from "@/core/staff/db";
import { purgeSupportAttachments, staffLabels } from "@/core/support/tickets";
import {
  KIND_LABEL, PRIORITY_LABEL, STATUS_LABEL, TICKET_KINDS, TICKET_PRIORITIES, parseTicketRef, ticketRef,
  type TicketKind, type TicketPriority, type TicketStatus,
} from "@/core/support/ticket-labels";
import { PageTitle, Panel, StatStrip, Tabs, Table, Td, Pill, Pager, ButtonLink, MenuLink, qs, sp, inputCls, labelCls } from "../_ui/ui";
import { Dropdown } from "../_ui/shell";
import { StaffForm } from "../_ui/staff-form";
import { assignTicketAction } from "../_actions/tickets";

export const metadata = { title: "Tickets d'assistance" };

type Row = {
  id: string; number: number; kind: TicketKind; subject: string; status: TicketStatus; priority: TicketPriority;
  organization_id: string | null; assignee_staff_id: string | null; due_at: string | null; updated_at: string; created_at: string;
  requester_email: string | null; deleted_at: string | null; merged_into: string | null;
  organizations: { name: string } | null;
};

const TABS = ["active", "new", "open", "waiting_customer", "overdue", "resolved", "closed", "all", "deleted"] as const;
type Tab = (typeof TABS)[number];
const TAB_LABEL: Record<Tab, string> = {
  active: "À traiter",
  new: "Nouveaux",
  open: "En cours",
  waiting_customer: "En attente client",
  overdue: "En retard",
  resolved: "Résolus",
  closed: "Clos",
  all: "Tous",
  deleted: "Supprimés",
};

export default async function TicketsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const staff = await requireStaff("tickets.read", "/admin/tickets");
  const params = await searchParams;
  const page = pageOf(params.p);
  const tabRaw = sp(params.tab) as Tab;
  const tab: Tab = TABS.includes(tabRaw) && (tabRaw !== "deleted" || can(staff.role, "tickets.edit")) ? tabRaw : "active";
  const kind = (TICKET_KINDS as readonly string[]).includes(sp(params.kind)) ? (sp(params.kind) as TicketKind) : "";
  const priority = (TICKET_PRIORITIES as readonly string[]).includes(sp(params.priority)) ? (sp(params.priority) as TicketPriority) : "";
  const mine = sp(params.mine) === "1";
  const unassigned = sp(params.unassigned) === "1";
  const search = sp(params.q).slice(0, 100);
  const filters = { tab, kind, priority, mine: mine ? 1 : undefined, unassigned: unassigned ? 1 : undefined, q: search || undefined };
  const db = staffDb();
  const now = new Date(nowMs()).toISOString();
  const since30 = new Date(nowMs() - 30 * 86_400_000).toISOString();

  // Purge des pièces jointes expirées (fichiers Storage), au plus toutes les 6 heures, sans bloquer la page
  if (!(await staffLimited("support-purge", 1, 21_600))) void purgeSupportAttachments().catch(() => 0);

  const head = { count: "exact" as const, head: true };
  const live = () => db.from("support_tickets").select("id", head).is("deleted_at", null);
  const [cNew, cOpen, cWaiting, cOverdue, cMine, sat] = await Promise.all([
    live().eq("status", "new"),
    live().eq("status", "open"),
    live().eq("status", "waiting_customer"),
    live().in("status", ["new", "open"]).lt("due_at", now),
    live().in("status", ["new", "open", "waiting_customer"]).eq("assignee_staff_id", staff.userId),
    db.from("support_tickets").select("satisfaction").not("satisfaction", "is", null).gte("closed_at", since30).limit(2000),
  ]);
  const scores = ((sat.data ?? []) as { satisfaction: number }[]).map((r) => r.satisfaction);
  const avg = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null;

  let q = db
    .from("support_tickets")
    .select("id, number, kind, subject, status, priority, organization_id, assignee_staff_id, due_at, updated_at, created_at, requester_email, deleted_at, merged_into, organizations(name)");
  if (tab === "deleted") q = q.not("deleted_at", "is", null);
  else q = q.is("deleted_at", null);
  if (tab === "active") q = q.in("status", ["new", "open", "waiting_customer"]);
  else if (tab === "overdue") q = q.in("status", ["new", "open"]).lt("due_at", now);
  else if (tab !== "all" && tab !== "deleted") q = q.eq("status", tab);
  if (kind) q = q.eq("kind", kind);
  if (priority) q = q.eq("priority", priority);
  if (mine) q = q.eq("assignee_staff_id", staff.userId);
  if (unassigned) q = q.is("assignee_staff_id", null);
  const num = search ? parseTicketRef(search) : null;
  if (num) q = q.eq("number", num);
  else if (search) q = q.ilike("subject", `%${search.replace(/[%_\\]/g, (c) => `\\${c}`)}%`);
  // File de travail : les plus urgents d'abord (échéance la plus proche) ; sinon les plus récents
  q = tab === "active" || tab === "overdue" || tab === "new" || tab === "open" ? q.order("due_at", { ascending: true, nullsFirst: false }) : q.order("updated_at", { ascending: false });
  const { data } = await q.range((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const rows = (data ?? []) as unknown as Row[];

  const labels = new Map((await staffLabels()).map((s) => [s.userId, s.label]));
  const who = (id: string | null) => (!id ? null : id === staff.userId ? "Vous" : (labels.get(id) ?? "Ancien membre"));
  const canAssign = can(staff.role, "tickets.assign");
  const canReply = can(staff.role, "tickets.reply");

  const tabs = TABS.filter((t) => t !== "deleted" || can(staff.role, "tickets.edit")).map((t) => ({
    key: t,
    label: TAB_LABEL[t],
    href: qs("/admin/tickets", { ...filters, tab: t, p: undefined }),
    count: t === "new" ? (cNew.count ?? 0) : t === "open" ? (cOpen.count ?? 0) : t === "waiting_customer" ? (cWaiting.count ?? 0) : t === "overdue" ? (cOverdue.count ?? 0) : undefined,
  }));

  return (
    <>
      <PageTitle
        title="Tickets d'assistance"
        description="Toutes les demandes des clients au même endroit : questions posées depuis la console, problèmes signalés en un clic, signalements et messages du formulaire de contact du site."
        help={
          <>
            Un nouveau ticket est attribué automatiquement au membre de permanence sur le canal « Tickets » (sinon il reste dans la file, non attribué).
            L&apos;échéance dépend de la priorité : urgente 4 h, haute 24 h, normale 72 h, basse 7 jours. Une réponse au client lui est envoyée par mail ;
            une <strong>note interne</strong> reste dans la console et n&apos;est jamais visible du client.
          </>
        }
        actions={
          <>
            <ButtonLink href={qs("/admin/tickets", { tab: "active", mine: 1 })}>Mes tickets ({cMine.count ?? 0})</ButtonLink>
            <Dropdown label="Outils de l'assistance">
              {can(staff.role, "tickets.templates") && <MenuLink href="/admin/tickets/modeles" label="Réponses types" hint="Créer et modifier les réponses toutes faites." />}
              <MenuLink href="/admin/permanences" label="Permanences" hint="Qui est de garde, prendre un créneau." />
              {can(staff.role, "bugs.read") && <MenuLink href="/admin/bugs" label="Bugs signalés" hint="Détail technique anonymisé des signalements." />}
            </Dropdown>
          </>
        }
      />

      <StatStrip
        items={[
          { label: "Nouveaux", value: cNew.count ?? 0, hint: "pas encore pris en charge", tone: (cNew.count ?? 0) > 0 ? "blue" : "slate" },
          { label: "En cours", value: cOpen.count ?? 0, hint: "chez l'équipe" },
          { label: "En attente du client", value: cWaiting.count ?? 0, hint: "réponse attendue" },
          { label: "En retard", value: cOverdue.count ?? 0, hint: "échéance dépassée", tone: (cOverdue.count ?? 0) > 0 ? "red" : "green" },
          { label: "Satisfaction (30 jours)", value: avg == null ? "—" : `${avg.toFixed(1).replace(".", ",")} / 5`, hint: scores.length ? `${scores.length} avis` : "aucun avis encore", tone: avg == null ? "slate" : avg >= 4 ? "green" : avg >= 3 ? "amber" : "red" },
        ]}
      />

      <Tabs items={tabs} current={tab} />

      <form method="get" action="/admin/tickets" className="mb-5 flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200/80 bg-white p-4">
        <input type="hidden" name="tab" value={tab} />
        <div>
          <label htmlFor="f-q" className={labelCls}>Numéro ou sujet</label>
          <input id="f-q" name="q" defaultValue={search} placeholder="T-000123 ou mot du sujet" className={`${inputCls} w-56`} />
        </div>
        <div>
          <label htmlFor="f-kind" className={labelCls}>Sorte</label>
          <select id="f-kind" name="kind" defaultValue={kind} className={inputCls}>
            <option value="">Toutes</option>
            {TICKET_KINDS.map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="f-priority" className={labelCls}>Priorité</label>
          <select id="f-priority" name="priority" defaultValue={priority} className={inputCls}>
            <option value="">Toutes</option>
            {TICKET_PRIORITIES.map((p) => <option key={p} value={p}>{PRIORITY_LABEL[p].label}</option>)}
          </select>
        </div>
        <fieldset className="flex items-center gap-4 pb-2.5">
          <legend className="sr-only">Attribution</legend>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="mine" value="1" defaultChecked={mine} className="size-4 accent-[#1a56cf]" /> Attribués à moi</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="unassigned" value="1" defaultChecked={unassigned} className="size-4 accent-[#1a56cf]" /> Non attribués</label>
        </fieldset>
        <button className="h-10 rounded-lg bg-[#0d2556] px-4 text-sm font-semibold text-white hover:bg-[#0a1d44] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#1a56cf]">Filtrer</button>
        {(kind || priority || mine || unassigned || search) && (
          <Link href={qs("/admin/tickets", { tab })} className="pb-2.5 text-sm text-[#1a56cf] underline-offset-4 hover:underline">Effacer les filtres</Link>
        )}
      </form>

      <Panel title={`${TAB_LABEL[tab]}${rows.length > PAGE_SIZE ? ` (plus de ${PAGE_SIZE})` : ` (${rows.length})`}`} id="list" description="Cliquez sur un numéro pour ouvrir la conversation. Les options de chaque ticket sont dans « Actions »." flush>
        <Table caption="Tickets d'assistance" head={["N°", "Sujet", "Entreprise ou contact", "Statut", "Priorité", "Échéance", "Attribué à", "Mis à jour", "Actions"]} empty={!rows.length}>
          {rows.slice(0, PAGE_SIZE).map((t) => {
            const late = !!t.due_at && t.due_at < now && (t.status === "new" || t.status === "open") && !t.deleted_at;
            return (
              <tr key={t.id}>
                <Td mono className="whitespace-nowrap"><Link className="font-semibold text-[#1a56cf] hover:underline" href={`/admin/tickets/${t.id}`}>{ticketRef(t.number)}</Link></Td>
                <Td className="max-w-xs">
                  <Link href={`/admin/tickets/${t.id}`} className="block truncate font-medium text-slate-900 hover:underline">{t.subject}</Link>
                  <span className="text-xs text-slate-500">{KIND_LABEL[t.kind]}{t.merged_into ? " · fusionné" : ""}</span>
                </Td>
                <Td className="max-w-[12rem] truncate">{t.organizations?.name ?? (t.requester_email ? <span className="text-slate-500">Contact du site</span> : <span className="text-slate-400">Anonyme</span>)}</Td>
                <Td><Pill tone={STATUS_LABEL[t.status].tone}>{STATUS_LABEL[t.status].label}</Pill></Td>
                <Td><Pill tone={PRIORITY_LABEL[t.priority].tone}>{PRIORITY_LABEL[t.priority].label}</Pill></Td>
                <Td className={`whitespace-nowrap ${late ? "font-semibold text-red-700" : ""}`}>{t.due_at ? fmtDate(t.due_at) : "—"}{late && <span className="sr-only"> (en retard)</span>}{late && <span aria-hidden> ⚠</span>}</Td>
                <Td>{who(t.assignee_staff_id) ?? <span className="text-slate-400">Non attribué</span>}</Td>
                <Td className="whitespace-nowrap text-slate-500">{fmtDate(t.updated_at)}</Td>
                <Td>
                  <Dropdown label="Actions">
                    <MenuLink href={`/admin/tickets/${t.id}`} label="Ouvrir la conversation" hint="Messages, notes internes, réponse." />
                    {t.organization_id && can(staff.role, "orgs.read") && <MenuLink href={`/admin/entreprises/${t.organization_id}`} label="Voir l'entreprise" hint="Fiche complète dans le réseau." />}
                    {canReply && !t.deleted_at && t.assignee_staff_id !== staff.userId && (
                      <StaffForm action={assignTicketAction} submit="Me l'attribuer" tone="secondary" className="px-2 pb-1">
                        <input type="hidden" name="id" value={t.id} />
                        <input type="hidden" name="assignee" value="me" />
                      </StaffForm>
                    )}
                    {canAssign && !t.deleted_at && t.assignee_staff_id && (
                      <StaffForm action={assignTicketAction} submit="Remettre dans la file" tone="secondary" className="px-2 pb-1">
                        <input type="hidden" name="id" value={t.id} />
                        <input type="hidden" name="assignee" value="none" />
                      </StaffForm>
                    )}
                  </Dropdown>
                </Td>
              </tr>
            );
          })}
        </Table>
        <div className="px-5 pb-4">
          <Pager page={page} hasNext={rows.length > PAGE_SIZE} href={(p) => qs("/admin/tickets", { ...filters, p })} />
        </div>
      </Panel>
    </>
  );
}
