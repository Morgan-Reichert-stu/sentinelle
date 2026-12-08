"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { runStaffAction, StaffError, type StaffActionResult } from "@/core/staff/staff";
import { isUuid } from "@/core/staff/db";
import {
  assignTicket, createShift, deleteShift, deleteTemplate, deleteTicket, editTicket, mergeTicket, restoreTicket,
  saveTemplate, setTicketPriority, setTicketStatus, staffReply,
} from "@/core/support/tickets";
import { parseTicketRef, SHIFT_CHANNELS, TICKET_KINDS, TICKET_PRIORITIES, TICKET_STATUSES, type TicketStatus } from "@/core/support/ticket-labels";

/** Actions de la console : tickets d'assistance, réponses types, permanences. Toutes passent par runStaffAction. */
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
function ticketId(form: FormData) {
  const id = str(form, "id");
  if (!isUuid(id)) throw new StaffError("Ticket inconnu.");
  return id;
}
const refresh = (id?: string) => {
  revalidatePath("/admin/tickets");
  if (id) revalidatePath(`/admin/tickets/${id}`);
};

/** Datetime-local (heure de Paris) → Date. Le navigateur envoie « 2026-12-08T14:30 » sans fuseau. */
function parisLocal(v: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)) return new Date(NaN);
  const asUtc = new Date(`${v}:00Z`);
  const paris = new Date(asUtc.toLocaleString("en-US", { timeZone: "Europe/Paris" }));
  const utc = new Date(asUtc.toLocaleString("en-US", { timeZone: "UTC" }));
  return new Date(asUtc.getTime() - (paris.getTime() - utc.getTime()));
}

// --- Conversation -------------------------------------------------------------
export async function replyTicket(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "tickets.reply" }, async (staff) => {
    const id = ticketId(form);
    const msg = await staffReply(staff, id, str(form, "body"), form.get("internal") === "on", null);
    refresh(id);
    return msg;
  });
}

export async function changeTicketStatus(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "tickets.reply" }, async (staff) => {
    const id = ticketId(form);
    const status = str(form, "status") as TicketStatus;
    if (!TICKET_STATUSES.includes(status)) throw new StaffError("Statut inconnu.");
    const msg = await setTicketStatus(staff, id, status);
    refresh(id);
    return msg;
  });
}

// --- Attribution, priorité, échéance -----------------------------------------
export async function assignTicketAction(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  const self = str(form, "assignee") === "me";
  // Se l'attribuer à soi relève du support ; attribuer à quelqu'un d'autre, de la modération
  return runStaffAction(form, { permission: self ? "tickets.reply" : "tickets.assign" }, async (staff) => {
    const id = ticketId(form);
    const raw = str(form, "assignee");
    const assignee = raw === "me" ? staff.userId : raw === "" || raw === "none" ? null : raw;
    if (assignee && !isUuid(assignee)) throw new StaffError("Membre inconnu.");
    const msg = await assignTicket(staff, id, assignee);
    refresh(id);
    return msg;
  });
}

export async function priorityTicket(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "tickets.assign" }, async (staff) => {
    const id = ticketId(form);
    const p = z.enum(TICKET_PRIORITIES).safeParse(str(form, "priority"));
    if (!p.success) throw new StaffError("Priorité inconnue.");
    const dueRaw = str(form, "due_at");
    const due = dueRaw ? parisLocal(dueRaw) : null;
    if (due && Number.isNaN(due.getTime())) throw new StaffError("Échéance invalide.");
    const msg = await setTicketPriority(staff, id, p.data, due ? due.toISOString() : null);
    refresh(id);
    return msg;
  });
}

// --- Administration du ticket -------------------------------------------------
export async function editTicketAction(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "tickets.edit" }, async (staff) => {
    const id = ticketId(form);
    const k = z.enum(TICKET_KINDS).safeParse(str(form, "kind"));
    if (!k.success) throw new StaffError("Sorte inconnue.");
    const msg = await editTicket(staff, id, str(form, "subject"), k.data);
    refresh(id);
    return msg;
  });
}

export async function mergeTicketAction(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "tickets.edit" }, async (staff) => {
    const id = ticketId(form);
    const n = parseTicketRef(str(form, "target"));
    if (!n) throw new StaffError("Indiquez le numéro du ticket principal (ex. T-000123).");
    const msg = await mergeTicket(staff, id, n);
    refresh(id);
    return msg;
  });
}

export async function deleteTicketAction(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "tickets.edit" }, async (staff) => {
    const id = ticketId(form);
    const reason = str(form, "reason").slice(0, 500);
    if (reason.length < 5) throw new StaffError("Indiquez le motif de la suppression.");
    const msg = await deleteTicket(staff, id, reason);
    refresh(id);
    return msg;
  });
}

export async function restoreTicketAction(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "tickets.edit" }, async (staff) => {
    const id = ticketId(form);
    const msg = await restoreTicket(staff, id);
    refresh(id);
    return msg;
  });
}

// --- Réponses types -------------------------------------------------------------
export async function saveTemplateAction(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "tickets.templates" }, async (staff) => {
    const id = str(form, "id");
    if (id && !isUuid(id)) throw new StaffError("Réponse type inconnue.");
    const kindRaw = str(form, "kind");
    const kind = kindRaw ? z.enum(TICKET_KINDS).safeParse(kindRaw) : null;
    if (kind && !kind.success) throw new StaffError("Sorte inconnue.");
    const help = str(form, "help_url");
    if (help && (!/^(https:\/\/|\/)/.test(help) || help.length > 500)) throw new StaffError("Le lien d'aide commence par https:// ou par / (page de Sentinelle).");
    const msg = await saveTemplate(staff, { id: id || undefined, title: str(form, "title"), body: String(form.get("body") ?? ""), help_url: help || null, kind: kind?.success ? kind.data : null });
    revalidatePath("/admin/tickets/modeles");
    return msg;
  });
}

export async function deleteTemplateAction(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "tickets.templates" }, async (staff) => {
    const id = str(form, "id");
    if (!isUuid(id)) throw new StaffError("Réponse type inconnue.");
    const msg = await deleteTemplate(staff, id);
    revalidatePath("/admin/tickets/modeles");
    return msg;
  });
}

// --- Permanences ----------------------------------------------------------------
export async function createShiftAction(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "shifts.take" }, async (staff) => {
    const who = str(form, "staff_user_id") || staff.userId;
    if (!isUuid(who)) throw new StaffError("Membre inconnu.");
    const channel = z.enum(SHIFT_CHANNELS).safeParse(str(form, "channel"));
    if (!channel.success) throw new StaffError("Canal inconnu.");
    const msg = await createShift(staff, { staffUserId: who, starts: parisLocal(str(form, "starts_at")), ends: parisLocal(str(form, "ends_at")), channel: channel.data, publicName: str(form, "public_name") });
    revalidatePath("/admin/permanences");
    return msg;
  });
}

export async function deleteShiftAction(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "shifts.take" }, async (staff) => {
    const id = str(form, "id");
    if (!isUuid(id)) throw new StaffError("Créneau inconnu.");
    const msg = await deleteShift(staff, id);
    revalidatePath("/admin/permanences");
    return msg;
  });
}
