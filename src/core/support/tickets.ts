import "server-only";
import { randomUUID } from "node:crypto";
import { env } from "@/lib/env";
import { staffDb } from "@/core/staff/db";
import { logStaff, StaffError, type Staff } from "@/core/staff/staff";
import { can } from "@/core/staff/permissions";
import { sendMail } from "@/core/security/mailer";
import {
  ATTACHMENT_MAX, ATTACHMENT_TYPES, PRIORITY_HOURS, STATUS_LABEL, ticketRef,
  type ShiftChannel, type TicketKind, type TicketPriority, type TicketStatus,
} from "./ticket-labels";

/**
 * TICKETS D'ASSISTANCE ET PERMANENCES — logique serveur.
 * - Écritures par le client admin (service_role) APRÈS contrôle : getSession() côté client (organisation vérifiée ici),
 *   runStaffAction() côté équipe (droit + journal logStaff dans chaque fonction d'équipe).
 * - Les notes internes ne quittent jamais la console : jamais dans un mail, jamais lisibles par le client (RLS).
 * - Mail au client à chaque réponse publique de l'équipe et à la résolution. Aucun mail automatique vers une adresse
 *   saisie sur le site public tant que l'équipe n'a pas répondu (pas de relais de spam).
 */

export type Ticket = {
  id: string; number: number; kind: TicketKind; subject: string; status: TicketStatus; priority: TicketPriority;
  organization_id: string | null; requester_user_id: string | null; requester_email: string | null; requester_name: string | null;
  assignee_staff_id: string | null; due_at: string | null; bug_report_id: string | null; merged_into: string | null;
  satisfaction: number | null; satisfaction_comment: string | null;
  created_at: string; updated_at: string; closed_at: string | null; deleted_at: string | null;
};
export type TicketMessage = { id: string; ticket_id: string; author_kind: "customer" | "staff" | "system"; author_user_id: string | null; body: string; internal: boolean; created_at: string };
export type TicketAttachment = { id: string; ticket_id: string; message_id: string | null; storage_path: string; filename: string; mime: string; size: number; created_at: string };

const BUCKET = "support-attachments";
const db = () => staffDb();
const appUrl = () => env.APP_URL.replace(/\/$/, "");

export function dueFor(priority: TicketPriority, from = new Date()): string {
  return new Date(from.getTime() + PRIORITY_HOURS[priority] * 3_600_000).toISOString();
}

/** Texte saisi : retours à la ligne normalisés, caractères de contrôle retirés, longueur bornée. */
export function cleanText(v: unknown, max: number): string {
  return String(v ?? "")
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
    .trim()
    .slice(0, max);
}

async function getTicket(id: string): Promise<Ticket | null> {
  const { data } = await db().from("support_tickets").select("*").eq("id", id).maybeSingle();
  return (data as Ticket | null) ?? null;
}

async function requireTicket(id: string): Promise<Ticket> {
  const t = await getTicket(id);
  if (!t) throw new StaffError("Ticket introuvable.");
  return t;
}

async function addMessage(ticketId: string, m: { kind: TicketMessage["author_kind"]; userId?: string | null; body: string; internal?: boolean }) {
  const { data, error } = await db()
    .from("support_messages")
    .insert({ ticket_id: ticketId, author_kind: m.kind, author_user_id: m.userId ?? null, body: m.body, internal: m.internal ?? false })
    .select("id")
    .single();
  if (error || !data) throw new StaffError("Message non enregistré.");
  return data.id as string;
}

// -----------------------------------------------------------------------------
// Permanences
// -----------------------------------------------------------------------------
export type OnDuty = { public_name: string; channel: ShiftChannel; ends_at: string };

/** Qui est de permanence maintenant (prénom, canal, fin) — fonction publique de la base, sans donnée de compte. */
export async function onDutyNow(): Promise<OnDuty[]> {
  const { data, error } = await db().rpc("support_on_duty");
  if (error) return [];
  return (data ?? []) as OnDuty[];
}

/** Membre de l'équipe de permanence sur les tickets (le moins chargé), ou null. */
async function dutyAssignee(): Promise<string | null> {
  const now = new Date().toISOString();
  const { data } = await db().from("staff_shifts").select("staff_user_id").eq("channel", "tickets").lte("starts_at", now).gt("ends_at", now);
  const ids = [...new Set(((data ?? []) as { staff_user_id: string }[]).map((r) => r.staff_user_id))];
  if (ids.length === 0) return null;
  // Toujours membre de l'équipe ?
  const { data: members } = await db().from("staff_members").select("user_id").in("user_id", ids);
  const active = ((members ?? []) as { user_id: string }[]).map((m) => m.user_id);
  if (active.length === 0) return null;
  if (active.length === 1) return active[0];
  const loads = await Promise.all(
    active.map(async (uid) => {
      const { count } = await db().from("support_tickets").select("id", { count: "exact", head: true }).eq("assignee_staff_id", uid).in("status", ["new", "open"]).is("deleted_at", null);
      return { uid, n: count ?? 0 };
    }),
  );
  loads.sort((a, b) => a.n - b.n);
  return loads[0].uid;
}

// -----------------------------------------------------------------------------
// Pièces jointes
// -----------------------------------------------------------------------------
/** Signature des premiers octets : le type déclaré par le navigateur ne suffit pas. */
function sniff(buf: Uint8Array, mime: string): boolean {
  const b = (i: number) => buf[i];
  switch (mime) {
    case "image/png": return b(0) === 0x89 && b(1) === 0x50 && b(2) === 0x4e && b(3) === 0x47;
    case "image/jpeg": return b(0) === 0xff && b(1) === 0xd8 && b(2) === 0xff;
    case "image/webp": return b(0) === 0x52 && b(1) === 0x49 && b(2) === 0x46 && b(3) === 0x46 && b(8) === 0x57 && b(9) === 0x45 && b(10) === 0x42 && b(11) === 0x50;
    case "application/pdf": return b(0) === 0x25 && b(1) === 0x50 && b(2) === 0x44 && b(3) === 0x46;
    case "text/plain": {
      try {
        new TextDecoder("utf-8", { fatal: true }).decode(buf.slice(0, 65536));
        return !buf.slice(0, 65536).includes(0);
      } catch {
        return false;
      }
    }
    default: return false;
  }
}

/** Fichier valide ? Renvoie un message d'erreur en français, ou null. Fichier vide = pas de pièce jointe. */
export function attachmentError(file: File | null): string | null {
  if (!file || file.size === 0) return null;
  if (file.size > ATTACHMENT_MAX) return "La pièce jointe dépasse 5 Mo.";
  if (!ATTACHMENT_TYPES[file.type]) return "Type de fichier refusé : PNG, JPEG, WebP, PDF ou texte seulement.";
  return null;
}

async function storeAttachment(ticketId: string, messageId: string, file: File) {
  const err = attachmentError(file);
  if (err) throw new StaffError(err);
  const buf = new Uint8Array(await file.arrayBuffer());
  if (!sniff(buf, file.type)) throw new StaffError("Le contenu du fichier ne correspond pas à son type.");
  const path = `${ticketId}/${randomUUID()}.${ATTACHMENT_TYPES[file.type]}`;
  const filename = file.name.replace(/[\\/\u0000-\u001f]/g, "_").slice(0, 200) || `piece-jointe.${ATTACHMENT_TYPES[file.type]}`;
  const { error: up } = await db().storage.from(BUCKET).upload(path, buf, { contentType: file.type, upsert: false });
  if (up) {
    console.error("[support] dépôt de la pièce jointe impossible", up.message);
    throw new StaffError("La pièce jointe n'a pas pu être enregistrée.");
  }
  const { error } = await db().from("support_attachments").insert({ ticket_id: ticketId, message_id: messageId, storage_path: path, filename, mime: file.type, size: file.size });
  if (error) {
    await db().storage.from(BUCKET).remove([path]);
    throw new StaffError("La pièce jointe n'a pas pu être enregistrée.");
  }
}

/** Lien de téléchargement signé (60 s), après contrôle d'accès par l'appelant. */
export async function attachmentUrl(att: TicketAttachment): Promise<string | null> {
  const { data } = await db().storage.from(BUCKET).createSignedUrl(att.storage_path, 60, { download: att.filename });
  return data?.signedUrl ?? null;
}

/** Pièce jointe lisible par un membre de l'entreprise (ticket de son entreprise, message non interne). */
export async function customerAttachment(orgId: string, attachmentId: string): Promise<TicketAttachment | null> {
  const { data } = await db().from("support_attachments").select("*, support_tickets!inner(organization_id, deleted_at), support_messages(internal)").eq("id", attachmentId).maybeSingle();
  const row = data as (TicketAttachment & { support_tickets: { organization_id: string | null; deleted_at: string | null }; support_messages: { internal: boolean } | null }) | null;
  if (!row || row.support_tickets.organization_id !== orgId || row.support_tickets.deleted_at || row.support_messages?.internal) return null;
  return row;
}

export async function staffAttachment(attachmentId: string): Promise<TicketAttachment | null> {
  const { data } = await db().from("support_attachments").select("*").eq("id", attachmentId).maybeSingle();
  return (data as TicketAttachment | null) ?? null;
}

/** Purge des fichiers 90 jours après la fermeture (par l'API Storage ; la tâche planifiée en base est le filet). */
export async function purgeSupportAttachments(): Promise<number> {
  const { data, error } = await db().rpc("support_expired_attachments", { p_limit: 500 });
  if (error || !data?.length) return 0;
  const rows = data as { id: string; storage_path: string }[];
  const { error: rm } = await db().storage.from(BUCKET).remove(rows.map((r) => r.storage_path));
  if (rm) return 0;
  await db().from("support_attachments").delete().in("id", rows.map((r) => r.id));
  return rows.length;
}

// -----------------------------------------------------------------------------
// Création
// -----------------------------------------------------------------------------
type NewTicket = {
  kind: TicketKind;
  subject: string;
  body: string;
  priority?: TicketPriority;
  organizationId?: string | null;
  requesterUserId?: string | null;
  requesterEmail?: string | null;
  requesterName?: string | null;
  bugReportId?: string | null;
  file?: File | null;
};

/** Crée un ticket (client connecté, contact public ou bouton « Signaler un problème »). Attribué au membre de permanence s'il y en a un. */
export async function createTicket(input: NewTicket): Promise<{ id: string; number: number }> {
  const priority = input.priority ?? "normal";
  const assignee = await dutyAssignee().catch(() => null);
  const { data, error } = await db()
    .from("support_tickets")
    .insert({
      kind: input.kind,
      subject: cleanText(input.subject, 200),
      priority,
      due_at: dueFor(priority),
      organization_id: input.organizationId ?? null,
      requester_user_id: input.requesterUserId ?? null,
      requester_email: input.requesterEmail ?? null,
      requester_name: input.requesterName ?? null,
      bug_report_id: input.bugReportId ?? null,
      assignee_staff_id: assignee,
    })
    .select("id, number")
    .single();
  if (error || !data) {
    console.error("[support] création du ticket impossible", error?.message);
    throw new StaffError("La demande n'a pas pu être enregistrée. Réessayez dans un instant.");
  }
  const messageId = await addMessage(data.id, { kind: "customer", userId: input.requesterUserId, body: cleanText(input.body, 10_000) || "(sans message)" });
  if (assignee) await addMessage(data.id, { kind: "system", body: "Attribué automatiquement au membre de l'équipe de permanence.", internal: true });
  if (input.file && input.file.size > 0) {
    try {
      await storeAttachment(data.id, messageId, input.file);
    } catch (e) {
      // Le ticket reste créé : on note l'échec pour l'équipe, la personne est prévenue par le message renvoyé
      await addMessage(data.id, { kind: "system", body: `Pièce jointe refusée : ${e instanceof StaffError ? e.message : "erreur d'enregistrement"}.`, internal: true });
      throw new StaffError(`Votre demande ${ticketRef(data.number)} est enregistrée, mais la pièce jointe a été refusée : ${e instanceof StaffError ? e.message : "erreur d'enregistrement"}`);
    }
  }
  return { id: data.id, number: data.number };
}

// -----------------------------------------------------------------------------
// Côté client (membre d'une entreprise). L'appelant a fait getSession() ; on revérifie l'organisation ici.
// -----------------------------------------------------------------------------
async function customerTicket(orgId: string, id: string): Promise<Ticket> {
  const t = await getTicket(id);
  if (!t || t.organization_id !== orgId || t.deleted_at) throw new StaffError("Demande introuvable.");
  return t;
}

export async function customerReply(orgId: string, userId: string, id: string, body: string, file: File | null) {
  const t = await customerTicket(orgId, id);
  if (t.status === "closed" || t.merged_into) throw new StaffError("Cette demande est close : ouvrez une nouvelle demande si besoin.");
  const text = cleanText(body, 10_000);
  if (text.length < 2) throw new StaffError("Écrivez votre message.");
  const err = attachmentError(file);
  if (err) throw new StaffError(err);
  const messageId = await addMessage(t.id, { kind: "customer", userId, body: text });
  // Réponse du client : la demande repart chez l'équipe (rouverte si elle était résolue)
  const patch: Record<string, unknown> = { status: t.status === "new" ? "new" : "open" };
  if (t.status === "resolved") {
    patch.closed_at = null;
    patch.due_at = dueFor(t.priority);
  }
  await db().from("support_tickets").update(patch).eq("id", t.id);
  if (t.status === "resolved") await addMessage(t.id, { kind: "system", body: "Demande rouverte par la réponse du client." });
  if (file && file.size > 0) await storeAttachment(t.id, messageId, file);
}

export async function rateTicket(orgId: string, id: string, score: number, comment: string) {
  const t = await customerTicket(orgId, id);
  if (t.status !== "resolved" && t.status !== "closed") throw new StaffError("Vous pourrez noter la réponse une fois la demande résolue.");
  if (t.satisfaction != null) throw new StaffError("Vous avez déjà donné votre avis. Merci !");
  if (!Number.isInteger(score) || score < 1 || score > 5) throw new StaffError("Choisissez une note de 1 à 5.");
  await db().from("support_tickets").update({ satisfaction: score, satisfaction_comment: cleanText(comment, 1000) || null }).eq("id", t.id);
}

// -----------------------------------------------------------------------------
// Mails au client
// -----------------------------------------------------------------------------
async function requesterAddress(t: Ticket): Promise<string | null> {
  if (t.requester_user_id) {
    const { data } = await db().auth.admin.getUserById(t.requester_user_id);
    if (data?.user?.email) return data.user.email;
  }
  return t.requester_email;
}

async function mailCustomer(t: Ticket, kind: "reply" | "resolved", body?: string) {
  const to = await requesterAddress(t);
  if (!to) return false;
  const ref = ticketRef(t.number);
  const link = t.organization_id ? `${appUrl()}/support/${t.id}` : null;
  const how = link
    ? `Retrouvez la conversation et répondez depuis votre console : ${link}`
    : "Pour nous répondre, utilisez le formulaire de contact du site Sentinelle en indiquant ce numéro de demande.";
  const subject = kind === "reply" ? `[${ref}] Réponse de l'équipe Sentinelle` : `[${ref}] Votre demande est résolue`;
  const text =
    kind === "reply"
      ? `Bonjour,\n\nL'équipe Sentinelle a répondu à votre demande ${ref} « ${t.subject} » :\n\n${body ?? ""}\n\n${how}\n\nSentinelle ne vous demandera jamais un mot de passe, un code reçu par SMS ou un IBAN par mail.`
      : `Bonjour,\n\nVotre demande ${ref} « ${t.subject} » est résolue.${link ? `\n\nVous pouvez nous dire en un clic si la réponse vous a aidé : ${link}` : ""}\n\nSi le problème persiste, ${link ? "répondez simplement depuis votre console : la demande sera rouverte." : "écrivez-nous à nouveau en citant ce numéro."}\n\nSentinelle ne vous demandera jamais un mot de passe, un code reçu par SMS ou un IBAN par mail.`;
  return sendMail({ to, subject, text });
}

// -----------------------------------------------------------------------------
// Côté équipe : chaque fonction est appelée DANS runStaffAction (droit vérifié) et journalise.
// -----------------------------------------------------------------------------
export async function staffReply(staff: Staff, id: string, body: string, internal: boolean, file: File | null): Promise<string> {
  const t = await requireTicket(id);
  if (t.deleted_at) throw new StaffError("Ticket supprimé : restaurez-le d'abord.");
  if (t.merged_into) throw new StaffError("Ticket fusionné : répondez dans le ticket principal.");
  const text = cleanText(body, 10_000);
  if (text.length < 2) throw new StaffError("Écrivez le message.");
  const err = attachmentError(file);
  if (err) throw new StaffError(err);
  if (!internal && t.status === "closed") throw new StaffError("Ticket clos : rouvrez-le avant de répondre au client.");
  const messageId = await addMessage(t.id, { kind: "staff", userId: staff.userId, body: text, internal });
  if (file && file.size > 0) await storeAttachment(t.id, messageId, file);
  const patch: Record<string, unknown> = {};
  if (!t.assignee_staff_id) patch.assignee_staff_id = staff.userId;
  if (!internal && t.status !== "resolved") patch.status = "waiting_customer";
  else if (internal && t.status === "new") patch.status = "open";
  if (Object.keys(patch).length) await db().from("support_tickets").update(patch).eq("id", t.id);
  await logStaff(internal ? "ticket.note" : "ticket.replied", { type: "support_ticket", id: t.id }, { number: t.number, chars: text.length, attachment: !!file?.size }, staff.userId);
  if (internal) return "Note interne ajoutée (invisible du client).";
  const mailed = await mailCustomer(t, "reply", text);
  return mailed ? "Réponse envoyée et notifiée au client par mail." : "Réponse enregistrée (visible dans la console du client) ; aucun mail n'a pu partir.";
}

export async function setTicketStatus(staff: Staff, id: string, status: TicketStatus): Promise<string> {
  const t = await requireTicket(id);
  if (t.deleted_at) throw new StaffError("Ticket supprimé.");
  if (t.status === status) return "Statut inchangé.";
  const reopening = (t.status === "resolved" || t.status === "closed") && (status === "open" || status === "new" || status === "waiting_customer");
  if (reopening && !can(staff.role, "tickets.edit")) throw new StaffError("Rouvrir un ticket résolu ou clos est réservé aux administrateurs.");
  const closing = status === "resolved" || status === "closed";
  const patch: Record<string, unknown> = { status, closed_at: closing ? (t.closed_at ?? new Date().toISOString()) : null };
  if (reopening) patch.due_at = dueFor(t.priority);
  await db().from("support_tickets").update(patch).eq("id", t.id);
  await addMessage(t.id, { kind: "system", body: `Statut : ${STATUS_LABEL[t.status].label} → ${STATUS_LABEL[status].label}.` });
  await logStaff("ticket.status", { type: "support_ticket", id: t.id }, { before: { status: t.status }, after: { status } }, staff.userId);
  if (status === "resolved") {
    const mailed = await mailCustomer(t, "resolved");
    return mailed ? "Ticket résolu ; le client a été prévenu par mail." : "Ticket résolu (aucun mail n'a pu partir).";
  }
  return `Statut passé à « ${STATUS_LABEL[status].label} ».`;
}

export async function assignTicket(staff: Staff, id: string, assignee: string | null): Promise<string> {
  const t = await requireTicket(id);
  if (assignee) {
    const { data } = await db().from("staff_members").select("user_id").eq("user_id", assignee).maybeSingle();
    if (!data) throw new StaffError("Ce membre ne fait pas partie de l'équipe.");
  }
  if (t.assignee_staff_id === assignee) return "Attribution inchangée.";
  await db().from("support_tickets").update({ assignee_staff_id: assignee }).eq("id", t.id);
  await addMessage(t.id, { kind: "system", body: assignee ? "Ticket attribué à un membre de l'équipe." : "Ticket remis dans la file (non attribué).", internal: true });
  await logStaff("ticket.assigned", { type: "support_ticket", id: t.id }, { before: { assignee: t.assignee_staff_id }, after: { assignee } }, staff.userId);
  return assignee ? (assignee === staff.userId ? "Ticket pris en charge par vous." : "Ticket attribué.") : "Ticket remis dans la file.";
}

export async function setTicketPriority(staff: Staff, id: string, priority: TicketPriority, due: string | null): Promise<string> {
  const t = await requireTicket(id);
  let dueAt: string;
  if (due) {
    const d = new Date(due);
    if (Number.isNaN(d.getTime())) throw new StaffError("Échéance invalide.");
    dueAt = d.toISOString();
  } else dueAt = priority !== t.priority ? dueFor(priority, new Date(t.created_at)) : (t.due_at ?? dueFor(priority, new Date(t.created_at)));
  await db().from("support_tickets").update({ priority, due_at: dueAt }).eq("id", t.id);
  await logStaff("ticket.priority", { type: "support_ticket", id: t.id }, { before: { priority: t.priority, due_at: t.due_at }, after: { priority, due_at: dueAt } }, staff.userId);
  return "Priorité et échéance enregistrées.";
}

export async function editTicket(staff: Staff, id: string, subject: string, kind: TicketKind): Promise<string> {
  const t = await requireTicket(id);
  const s = cleanText(subject, 200);
  if (s.length < 3) throw new StaffError("Le sujet compte au moins 3 caractères.");
  await db().from("support_tickets").update({ subject: s, kind }).eq("id", t.id);
  await logStaff("ticket.edited", { type: "support_ticket", id: t.id }, { before: { subject: t.subject, kind: t.kind }, after: { subject: s, kind } }, staff.userId);
  return "Ticket modifié.";
}

/** Fusionne `id` dans le ticket numéro `targetNumber` : messages et pièces jointes déplacés, ticket source clos. */
export async function mergeTicket(staff: Staff, id: string, targetNumber: number): Promise<string> {
  const src = await requireTicket(id);
  const { data } = await db().from("support_tickets").select("*").eq("number", targetNumber).maybeSingle();
  const dst = data as Ticket | null;
  if (!dst || dst.deleted_at) throw new StaffError(`Ticket ${ticketRef(targetNumber)} introuvable.`);
  if (dst.id === src.id) throw new StaffError("Un ticket ne peut pas être fusionné avec lui-même.");
  if (dst.merged_into) throw new StaffError("Le ticket cible est lui-même fusionné : choisissez le ticket principal.");
  if (src.merged_into) throw new StaffError("Ce ticket est déjà fusionné.");
  // Jamais de conversation déplacée d'une entreprise vers une autre
  if (src.organization_id !== dst.organization_id) throw new StaffError("Les deux tickets doivent concerner la même entreprise (ou aucune).");
  await db().from("support_messages").update({ ticket_id: dst.id }).eq("ticket_id", src.id);
  await db().from("support_attachments").update({ ticket_id: dst.id }).eq("ticket_id", src.id);
  await db().from("support_tickets").update({ merged_into: dst.id, status: "closed", closed_at: new Date().toISOString() }).eq("id", src.id);
  await addMessage(dst.id, { kind: "system", body: `Le ticket ${ticketRef(src.number)} « ${src.subject} » a été fusionné ici.` });
  await addMessage(src.id, { kind: "system", body: `Fusionné dans ${ticketRef(dst.number)}.` });
  await logStaff("ticket.merged", { type: "support_ticket", id: src.id }, { into: dst.id, from_number: src.number, into_number: dst.number }, staff.userId);
  return `Ticket fusionné dans ${ticketRef(dst.number)}.`;
}

export async function deleteTicket(staff: Staff, id: string, reason: string): Promise<string> {
  const t = await requireTicket(id);
  if (t.deleted_at) return "Ticket déjà supprimé.";
  await db().from("support_tickets").update({ deleted_at: new Date().toISOString() }).eq("id", t.id);
  await logStaff("ticket.deleted", { type: "support_ticket", id: t.id }, { number: t.number, reason }, staff.userId);
  return "Ticket supprimé (récupérable 12 mois, puis effacé).";
}

export async function restoreTicket(staff: Staff, id: string): Promise<string> {
  const t = await requireTicket(id);
  const patch: Record<string, unknown> = { deleted_at: null };
  if (t.status === "resolved" || t.status === "closed") {
    if (t.merged_into) throw new StaffError("Un ticket fusionné ne se rouvre pas : travaillez dans le ticket principal.");
    Object.assign(patch, { status: "open", closed_at: null, due_at: dueFor(t.priority) });
  }
  await db().from("support_tickets").update(patch).eq("id", t.id);
  await addMessage(t.id, { kind: "system", body: "Ticket rouvert par l'équipe." });
  await logStaff("ticket.reopened", { type: "support_ticket", id: t.id }, { before: { status: t.status, deleted: !!t.deleted_at }, after: patch }, staff.userId);
  return "Ticket rouvert.";
}

// -----------------------------------------------------------------------------
// Réponses types
// -----------------------------------------------------------------------------
export type Template = { id: string; title: string; body: string; help_url: string | null; kind: TicketKind | null; updated_at: string };

export async function listTemplates(): Promise<Template[]> {
  const { data } = await db().from("support_templates").select("id, title, body, help_url, kind, updated_at").order("title");
  return (data ?? []) as Template[];
}

export async function saveTemplate(staff: Staff, t: { id?: string; title: string; body: string; help_url: string | null; kind: TicketKind | null }): Promise<string> {
  const row = { title: cleanText(t.title, 120), body: cleanText(t.body, 10_000), help_url: t.help_url, kind: t.kind };
  if (row.title.length < 3 || row.body.length < 1) throw new StaffError("Titre (3 caractères au moins) et texte obligatoires.");
  if (t.id) {
    const { data: before } = await db().from("support_templates").select("title, kind").eq("id", t.id).maybeSingle();
    if (!before) throw new StaffError("Réponse type introuvable.");
    const { error } = await db().from("support_templates").update(row).eq("id", t.id);
    if (error) throw new StaffError("Enregistrement impossible.");
    await logStaff("ticket_template.updated", { type: "support_template", id: t.id }, { before, after: { title: row.title, kind: row.kind } }, staff.userId);
    return "Réponse type modifiée.";
  }
  const { data, error } = await db().from("support_templates").insert({ ...row, created_by: staff.userId }).select("id").single();
  if (error || !data) throw new StaffError("Enregistrement impossible.");
  await logStaff("ticket_template.created", { type: "support_template", id: data.id }, { after: { title: row.title, kind: row.kind } }, staff.userId);
  return "Réponse type créée.";
}

export async function deleteTemplate(staff: Staff, id: string): Promise<string> {
  const { data: before } = await db().from("support_templates").select("title").eq("id", id).maybeSingle();
  if (!before) throw new StaffError("Réponse type introuvable.");
  await db().from("support_templates").delete().eq("id", id);
  await logStaff("ticket_template.deleted", { type: "support_template", id }, { before }, staff.userId);
  return "Réponse type supprimée.";
}

// -----------------------------------------------------------------------------
// Permanences (planning)
// -----------------------------------------------------------------------------
export type Shift = { id: string; staff_user_id: string; starts_at: string; ends_at: string; channel: ShiftChannel; public_name: string; created_by: string | null };

export async function listShifts(fromIso: string, toIso: string): Promise<Shift[]> {
  const { data } = await db().from("staff_shifts").select("id, staff_user_id, starts_at, ends_at, channel, public_name, created_by").lt("starts_at", toIso).gt("ends_at", fromIso).order("starts_at");
  return (data ?? []) as Shift[];
}

export async function createShift(staff: Staff, s: { staffUserId: string; starts: Date; ends: Date; channel: ShiftChannel; publicName: string }): Promise<string> {
  if (s.staffUserId !== staff.userId && !can(staff.role, "shifts.manage")) throw new StaffError("Organiser la permanence d'un autre membre est réservé aux administrateurs.");
  if (Number.isNaN(s.starts.getTime()) || Number.isNaN(s.ends.getTime()) || s.ends <= s.starts) throw new StaffError("La fin doit suivre le début.");
  if (s.ends.getTime() - s.starts.getTime() > 24 * 3_600_000) throw new StaffError("Un créneau dure 24 heures au plus.");
  if (s.ends.getTime() < Date.now()) throw new StaffError("Ce créneau est déjà passé.");
  if (s.starts.getTime() > Date.now() + 90 * 86_400_000) throw new StaffError("Planifiez au plus 90 jours à l'avance.");
  const name = cleanText(s.publicName, 40);
  if (!/^[\p{L}][\p{L}' -]{0,39}$/u.test(name)) throw new StaffError("Prénom affiché : lettres seulement (40 caractères au plus).");
  const { data: member } = await db().from("staff_members").select("user_id").eq("user_id", s.staffUserId).maybeSingle();
  if (!member) throw new StaffError("Ce membre ne fait pas partie de l'équipe.");
  // Pas deux créneaux qui se chevauchent pour la même personne sur le même canal
  const { count } = await db().from("staff_shifts").select("id", { count: "exact", head: true }).eq("staff_user_id", s.staffUserId).eq("channel", s.channel).lt("starts_at", s.ends.toISOString()).gt("ends_at", s.starts.toISOString());
  if ((count ?? 0) > 0) throw new StaffError("Ce membre a déjà une permanence sur ce canal pendant ce créneau.");
  const row = { staff_user_id: s.staffUserId, starts_at: s.starts.toISOString(), ends_at: s.ends.toISOString(), channel: s.channel, public_name: name, created_by: staff.userId };
  const { data, error } = await db().from("staff_shifts").insert(row).select("id").single();
  if (error || !data) throw new StaffError("Enregistrement impossible.");
  await logStaff("shift.created", { type: "staff_shift", id: data.id }, { after: { ...row, created_by: undefined } }, staff.userId);
  return s.staffUserId === staff.userId ? "Permanence enregistrée : votre prénom sera affiché pendant le créneau." : "Permanence enregistrée pour ce membre.";
}

export async function deleteShift(staff: Staff, id: string): Promise<string> {
  const { data } = await db().from("staff_shifts").select("staff_user_id, starts_at, ends_at, channel").eq("id", id).maybeSingle();
  if (!data) throw new StaffError("Créneau introuvable.");
  if (data.staff_user_id !== staff.userId && !can(staff.role, "shifts.manage")) throw new StaffError("Seul un administrateur retire la permanence d'un autre membre.");
  if (new Date(data.ends_at).getTime() < Date.now()) throw new StaffError("Un créneau passé reste dans l'historique.");
  // Créneau en cours : on l'arrête maintenant (l'historique garde le début)
  if (new Date(data.starts_at).getTime() <= Date.now()) {
    await db().from("staff_shifts").update({ ends_at: new Date().toISOString() }).eq("id", id);
    await logStaff("shift.ended", { type: "staff_shift", id }, { before: data }, staff.userId);
    return "Permanence arrêtée maintenant.";
  }
  await db().from("staff_shifts").delete().eq("id", id);
  await logStaff("shift.deleted", { type: "staff_shift", id }, { before: data }, staff.userId);
  return "Créneau retiré.";
}

/** Libellé d'un membre de l'équipe pour la console : prénom de permanence le plus récent, sinon identifiant court. */
export async function staffLabels(): Promise<{ userId: string; role: string; label: string }[]> {
  const { data: members } = await db().from("staff_members").select("user_id, role").order("created_at");
  const rows = (members ?? []) as { user_id: string; role: string }[];
  const { data: shifts } = await db().from("staff_shifts").select("staff_user_id, public_name, starts_at").order("starts_at", { ascending: false }).limit(500);
  const names = new Map<string, string>();
  for (const s of (shifts ?? []) as { staff_user_id: string; public_name: string }[]) if (!names.has(s.staff_user_id)) names.set(s.staff_user_id, s.public_name);
  return rows.map((r) => ({ userId: r.user_id, role: r.role, label: names.get(r.user_id) ?? `Membre ${r.user_id.slice(0, 4)}` }));
}
