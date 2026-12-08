import Link from "next/link";
import { notFound } from "next/navigation";
import { env } from "@/lib/env";
import { requireStaff, logStaff } from "@/core/staff/staff";
import { can } from "@/core/staff/permissions";
import { staffDb, fmtDate, isUuid, maskEmail, nowMs } from "@/core/staff/db";
import { listTemplates, staffLabels, type Ticket, type TicketAttachment, type TicketMessage } from "@/core/support/tickets";
import { KIND_LABEL, PRIORITY_LABEL, STATUS_LABEL, TICKET_KINDS, TICKET_PRIORITIES, TICKET_STATUSES, ticketRef } from "@/core/support/ticket-labels";
import { PageTitle, Panel, Pill, ButtonLink, inputCls, labelCls } from "../../_ui/ui";
import { StaffForm } from "../../_ui/staff-form";
import { TicketReplyForm } from "../../_ui/tickets-reply";
import {
  assignTicketAction, changeTicketStatus, deleteTicketAction, editTicketAction, mergeTicketAction, priorityTicket, restoreTicketAction,
} from "../../_actions/tickets";

export const metadata = { title: "Ticket d'assistance" };

/** Valeur pour <input type="datetime-local"> à l'heure de Paris. */
function parisInput(iso: string | null): string {
  if (!iso) return "";
  const p = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
  return p.replace(" ", "T");
}

const fmtSize = (n: number) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} Ko` : `${(n / 1024 / 1024).toFixed(1).replace(".", ",")} Mo`);

export default async function TicketPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const staff = await requireStaff("tickets.read", `/admin/tickets/${id}`);
  const db = staffDb();
  const { data } = await db.from("support_tickets").select("*, organizations(name)").eq("id", id).maybeSingle();
  const t = data as (Ticket & { organizations: { name: string } | null }) | null;
  if (!t) notFound();
  await logStaff("ticket.viewed", { type: "support_ticket", id }, { number: t.number }, staff.userId);

  const [{ data: msgs }, { data: atts }, templates, team, merged] = await Promise.all([
    db.from("support_messages").select("*").eq("ticket_id", id).order("created_at"),
    db.from("support_attachments").select("*").eq("ticket_id", id).order("created_at"),
    can(staff.role, "tickets.reply") ? listTemplates() : Promise.resolve([]),
    staffLabels(),
    t.merged_into ? db.from("support_tickets").select("id, number").eq("id", t.merged_into).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  const messages = (msgs ?? []) as TicketMessage[];
  const attachments = (atts ?? []) as TicketAttachment[];
  const byMessage = new Map<string, TicketAttachment[]>();
  for (const a of attachments) {
    const k = a.message_id ?? "_";
    byMessage.set(k, [...(byMessage.get(k) ?? []), a]);
  }
  const labels = new Map(team.map((s) => [s.userId, s.label]));
  const who = (uid: string | null) => (!uid ? "Équipe" : uid === staff.userId ? "Vous" : (labels.get(uid) ?? "Ancien membre"));
  const requester = t.requester_name ?? (t.organizations?.name ? `Client · ${t.organizations.name}` : "Client");
  const late = !!t.due_at && new Date(t.due_at).getTime() < nowMs() && (t.status === "new" || t.status === "open");
  const mergedInto = merged.data as { id: string; number: number } | null;
  const canReply = can(staff.role, "tickets.reply");
  const canAssign = can(staff.role, "tickets.assign");
  const canEdit = can(staff.role, "tickets.edit");
  const isClosed = t.status === "resolved" || t.status === "closed";
  const tplForKind = templates.filter((x) => !x.kind || x.kind === t.kind);

  return (
    <>
      <PageTitle
        title={`${ticketRef(t.number)} · ${t.subject}`}
        description={`${KIND_LABEL[t.kind]} ouvert le ${fmtDate(t.created_at)}. Dernière mise à jour le ${fmtDate(t.updated_at)}.`}
        actions={<ButtonLink href="/admin/tickets">← Retour à la file</ButtonLink>}
      />

      {t.deleted_at && (
        <p role="status" className="mb-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800 ring-1 ring-red-200">
          Ticket supprimé le {fmtDate(t.deleted_at)} : invisible du client, effacé définitivement 12 mois après. {canEdit ? "Vous pouvez le restaurer dans le panneau de droite." : ""}
        </p>
      )}
      {mergedInto && (
        <p role="status" className="mb-5 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-700 ring-1 ring-slate-200">
          Ce ticket a été fusionné dans <Link className="font-semibold text-[#1a56cf] hover:underline" href={`/admin/tickets/${mergedInto.id}`}>{ticketRef(mergedInto.number)}</Link> : la conversation s&apos;y trouve désormais.
        </p>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0">
          <Panel title="Conversation" id="conv" description="Messages du client, réponses de l'équipe et événements. Les notes internes (fond jaune) ne sont jamais visibles du client.">
            {messages.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">Aucun message.</p>
            ) : (
              <ol className="space-y-3">
                {messages.map((m) => {
                  const files = byMessage.get(m.id) ?? [];
                  if (m.author_kind === "system") {
                    return (
                      <li key={m.id} className={`rounded-lg px-3 py-2 text-center text-xs ${m.internal ? "bg-amber-50 text-amber-900" : "text-slate-500"}`}>
                        {m.body} · {fmtDate(m.created_at)}{m.internal && " · interne"}
                      </li>
                    );
                  }
                  const tone = m.internal ? "bg-amber-50 ring-amber-300" : m.author_kind === "staff" ? "bg-[#eef3fd] ring-[#1a56cf]/20 ml-6" : "bg-white ring-slate-200 mr-6";
                  return (
                    <li key={m.id} className={`rounded-xl p-4 ring-1 ${tone}`}>
                      <p className="mb-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                        <span className="font-semibold text-slate-800">{m.author_kind === "staff" ? `${who(m.author_user_id)} (équipe Sentinelle)` : requester}</span>
                        <span>{fmtDate(m.created_at)}</span>
                        {m.internal && <Pill tone="amber">Note interne</Pill>}
                      </p>
                      <p className="whitespace-pre-line text-sm leading-relaxed text-slate-900">{m.body}</p>
                      {files.length > 0 && (
                        <ul className="mt-2 space-y-1 text-sm">
                          {files.map((a) => (
                            <li key={a.id}>
                              <a className="text-[#1a56cf] underline-offset-4 hover:underline" href={`/admin/tickets/piece/${a.id}`}>📎 {a.filename}</a>
                              <span className="ml-2 text-xs text-slate-500">{fmtSize(a.size)}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ol>
            )}
          </Panel>

          {canReply && !t.deleted_at && !mergedInto && (
            <Panel title="Répondre" id="reply" description={t.status === "closed" ? "Ticket clos : seule une note interne est possible (rouvrez-le pour répondre au client)." : "Vouvoiement, phrases courtes, l'action à faire. Jamais de demande de mot de passe, de code ni d'IBAN."}>
              <TicketReplyForm ticketId={t.id} templates={tplForKind} canReplyCustomer={t.status !== "closed"} appUrl={env.APP_URL.replace(/\/$/, "")} />
            </Panel>
          )}
        </div>

        <aside aria-label="Informations du ticket">
          <Panel title="Suivi" id="state">
            <dl className="grid grid-cols-[7rem_1fr] gap-x-3 gap-y-2 text-sm">
              <dt className="text-slate-500">Statut</dt><dd><Pill tone={STATUS_LABEL[t.status].tone}>{STATUS_LABEL[t.status].label}</Pill></dd>
              <dt className="text-slate-500">Priorité</dt><dd><Pill tone={PRIORITY_LABEL[t.priority].tone}>{PRIORITY_LABEL[t.priority].label}</Pill></dd>
              <dt className="text-slate-500">Échéance</dt><dd className={late ? "font-semibold text-red-700" : ""}>{t.due_at ? fmtDate(t.due_at) : "—"}{late && " (dépassée)"}</dd>
              <dt className="text-slate-500">Attribué à</dt><dd>{t.assignee_staff_id ? who(t.assignee_staff_id) : <span className="text-slate-400">Non attribué</span>}</dd>
              <dt className="text-slate-500">Entreprise</dt>
              <dd>{t.organization_id ? (can(staff.role, "orgs.read") ? <Link className="text-[#1a56cf] hover:underline" href={`/admin/entreprises/${t.organization_id}`}>{t.organizations?.name ?? "Voir la fiche"}</Link> : (t.organizations?.name ?? "Jointe")) : <span className="text-slate-400">Aucune</span>}</dd>
              {(t.requester_email || t.requester_name) && (<><dt className="text-slate-500">Contact</dt><dd>{t.requester_name ?? "—"}<br /><span className="font-mono text-xs text-slate-500">{maskEmail(t.requester_email)}</span></dd></>)}
              <dt className="text-slate-500">Bug lié</dt>
              <dd>{t.bug_report_id ? (can(staff.role, "bugs.read") ? <Link className="text-[#1a56cf] hover:underline" href={`/admin/bugs?id=${t.bug_report_id}`}>Voir le signalement technique</Link> : "Oui") : <span className="text-slate-400">Aucun</span>}</dd>
              {t.satisfaction != null && (<><dt className="text-slate-500">Satisfaction</dt><dd>{"★".repeat(t.satisfaction)}{"☆".repeat(5 - t.satisfaction)} <span className="sr-only">{t.satisfaction} sur 5</span>{t.satisfaction_comment && <p className="mt-1 text-xs text-slate-600">« {t.satisfaction_comment} »</p>}</dd></>)}
            </dl>

            {canReply && !t.deleted_at && !mergedInto && (
              <StaffForm action={changeTicketStatus} submit="Changer le statut" tone="secondary" className="mt-4 border-t border-slate-100 pt-4">
                <input type="hidden" name="id" value={t.id} />
                <label htmlFor="status" className={labelCls}>Statut</label>
                <select id="status" name="status" defaultValue={t.status} className={`${inputCls} w-full`}>
                  {TICKET_STATUSES.filter((s) => canEdit || !isClosed || s === "resolved" || s === "closed").map((s) => <option key={s} value={s}>{STATUS_LABEL[s].label}</option>)}
                </select>
                <p className="mt-1 text-xs text-slate-500">« Résolu » prévient le client par mail et lui propose de noter la réponse.{!canEdit && isClosed ? " Rouvrir est réservé aux administrateurs." : ""}</p>
              </StaffForm>
            )}

            {!t.deleted_at && !mergedInto && (canAssign ? (
              <StaffForm action={assignTicketAction} submit="Attribuer" tone="secondary" className="mt-4 border-t border-slate-100 pt-4">
                <input type="hidden" name="id" value={t.id} />
                <label htmlFor="assignee" className={labelCls}>Attribution</label>
                <select id="assignee" name="assignee" defaultValue={t.assignee_staff_id ?? "none"} className={`${inputCls} w-full`}>
                  <option value="none">Non attribué (dans la file)</option>
                  {team.map((m) => <option key={m.userId} value={m.userId}>{m.userId === staff.userId ? "Moi" : m.label}</option>)}
                </select>
              </StaffForm>
            ) : canReply && t.assignee_staff_id !== staff.userId ? (
              <StaffForm action={assignTicketAction} submit="Me l'attribuer" tone="secondary" className="mt-4 border-t border-slate-100 pt-4">
                <input type="hidden" name="id" value={t.id} />
                <input type="hidden" name="assignee" value="me" />
              </StaffForm>
            ) : null)}

            {canAssign && !t.deleted_at && !mergedInto && (
              <StaffForm action={priorityTicket} submit="Enregistrer priorité et échéance" tone="secondary" className="mt-4 border-t border-slate-100 pt-4">
                <input type="hidden" name="id" value={t.id} />
                <label htmlFor="priority" className={labelCls}>Priorité</label>
                <select id="priority" name="priority" defaultValue={t.priority} className={`${inputCls} w-full`}>
                  {TICKET_PRIORITIES.map((p) => <option key={p} value={p}>{PRIORITY_LABEL[p].label} (délai {PRIORITY_LABEL[p].delay})</option>)}
                </select>
                <label htmlFor="due_at" className={`${labelCls} mt-3`}>Échéance (heure de Paris)</label>
                <input id="due_at" name="due_at" type="datetime-local" defaultValue={parisInput(t.due_at)} className={`${inputCls} w-full`} aria-describedby="due-hint" />
                <p id="due-hint" className="mt-1 text-xs text-slate-500">Laissez la date telle quelle pour garder l&apos;échéance ; en changeant seulement la priorité, l&apos;échéance est recalculée depuis l&apos;ouverture.</p>
              </StaffForm>
            )}
          </Panel>

          {canEdit && (
            <Panel title="Administration" id="admin" description="Réservé aux administrateurs. Chaque action est inscrite au journal de l'équipe.">
              {t.deleted_at || isClosed ? (
                !mergedInto && (
                  <StaffForm action={restoreTicketAction} submit={t.deleted_at ? "Restaurer le ticket" : "Rouvrir le ticket"} tone="secondary">
                    <input type="hidden" name="id" value={t.id} />
                    <p className="text-xs text-slate-500">{t.deleted_at ? "Le ticket redevient visible du client." : "Le ticket repasse « En cours » avec une nouvelle échéance."}</p>
                  </StaffForm>
                )
              ) : null}

              {!t.deleted_at && (
                <>
                  <StaffForm action={editTicketAction} submit="Modifier" tone="secondary" className={isClosed && !mergedInto ? "mt-4 border-t border-slate-100 pt-4" : ""}>
                    <input type="hidden" name="id" value={t.id} />
                    <label htmlFor="subject" className={labelCls}>Sujet</label>
                    <input id="subject" name="subject" defaultValue={t.subject} required minLength={3} maxLength={200} className={`${inputCls} w-full`} />
                    <label htmlFor="kind" className={`${labelCls} mt-3`}>Sorte</label>
                    <select id="kind" name="kind" defaultValue={t.kind} className={`${inputCls} w-full`}>
                      {TICKET_KINDS.map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}
                    </select>
                  </StaffForm>

                  {!mergedInto && (
                    <StaffForm action={mergeTicketAction} submit="Fusionner" tone="secondary" className="mt-4 border-t border-slate-100 pt-4" confirm="Fusionner ce ticket ? Ses messages seront déplacés dans le ticket principal et il sera clos.">
                      <input type="hidden" name="id" value={t.id} />
                      <label htmlFor="target" className={labelCls}>Fusionner avec le ticket</label>
                      <input id="target" name="target" placeholder="T-000123" required pattern="[Tt]?-?\d{1,12}" className={`${inputCls} w-full font-mono`} aria-describedby="merge-hint" />
                      <p id="merge-hint" className="mt-1 text-xs text-slate-500">Numéro du ticket principal, de la même entreprise. Ce ticket-ci sera clos et sa conversation déplacée.</p>
                    </StaffForm>
                  )}

                  <StaffForm action={deleteTicketAction} submit="Supprimer le ticket" tone="danger" className="mt-4 border-t border-slate-100 pt-4" confirm="Supprimer ce ticket ? Il disparaît de la console du client (restaurable pendant 12 mois).">
                    <input type="hidden" name="id" value={t.id} />
                    <label htmlFor="reason" className={labelCls}>Motif de la suppression</label>
                    <input id="reason" name="reason" required minLength={5} maxLength={500} placeholder="Doublon, spam, demande retirée…" className={`${inputCls} w-full`} />
                  </StaffForm>
                </>
              )}
            </Panel>
          )}
        </aside>
      </div>
    </>
  );
}
