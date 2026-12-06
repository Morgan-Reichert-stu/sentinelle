"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { audit } from "@/core/audit/log";
import { requirePermission } from "@/core/auth/session";
import { publishEvent } from "@/core/events/bus";
import { decoyIban } from "@/core/honeypots/iban";
import { env } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";

export type TrapState = { ok?: string; error?: string } | undefined;

const label = z.string().trim().min(3, "Indiquez où le piège est posé.").max(80);

/** Créer un piège : adresse sur un domaine de l'entreprise, lien piège ou IBAN leurre. */
export async function createTrap(_: TrapState, form: FormData): Promise<TrapState> {
  const session = await requirePermission("settings.manage");
  const kind = z.enum(["email", "link", "iban"]).parse(form.get("kind"));
  const l = label.safeParse(form.get("label"));
  if (!l.success) return { error: l.error.issues[0].message };
  let value: string;
  if (kind === "email") {
    const local = z.string().trim().toLowerCase().regex(/^[a-z0-9][a-z0-9._-]{1,40}$/, "Partie avant le @ : lettres, chiffres, point, tiret.").safeParse(form.get("local"));
    if (!local.success) return { error: local.error.issues[0].message };
    const domain = session.organization.emailDomains[0];
    if (!domain) return { error: "Déclarez d'abord un domaine de messagerie de l'entreprise." };
    value = `${local.data}@${domain}`;
  } else if (kind === "link") {
    value = randomBytes(18).toString("base64url");
  } else {
    if (!env.DEMO_MODE) return { error: "IBAN leurre : demandez à votre banque un compte dédié ou fermé, puis contactez-nous." };
    value = decoyIban();
  }
  const { error } = await createAdminClient().from("honeypots").insert({ organization_id: session.organization.id, kind, value, label: l.data, simulated: kind === "iban", created_by: session.member.id });
  if (error) return { error: error.code === "23505" ? "Ce piège existe déjà." : "Création impossible." };
  await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: "honeypot.created", metadata: { kind } });
  revalidatePath("/protection/pieges");
  return { ok: "Piège créé." };
}

export async function toggleTrap(form: FormData) {
  const session = await requirePermission("settings.manage");
  const id = z.uuid().parse(form.get("id"));
  const active = form.get("active") === "true";
  await createAdminClient().from("honeypots").update({ is_active: active }).eq("id", id).eq("organization_id", session.organization.id);
  await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: active ? "honeypot.enabled" : "honeypot.disabled", entityType: "honeypot", entityId: id });
  revalidatePath("/protection/pieges");
}

/**
 * DÉMO UNIQUEMENT : fait arriver un mail sur un piège (adresse piège, ou IBAN leurre cité),
 * analysé exactement comme un vrai mail.
 */
export async function simulateTrap(form: FormData) {
  const session = await requirePermission("mail.read");
  if (!env.DEMO_MODE) throw new Error("Simulation réservée à la démonstration.");
  const id = z.uuid().parse(form.get("id"));
  const db = createAdminClient();
  const { data: trap } = await db.from("honeypots").select("kind, value").eq("id", id).eq("organization_id", session.organization.id).single();
  if (!trap || trap.kind === "link") return;
  const mail =
    trap.kind === "email"
      ? { to: [trap.value], from_name: "Service Fournisseurs", from_address: "facturation@reglement-fournisseurs-express.com", subject: "Relance : facture impayée n° 2026-1184", body_text: "Bonjour,\n\nSauf erreur de notre part, la facture ci-jointe reste impayée. Merci de procéder au règlement aujourd'hui par virement.\n\nCordialement,\nService Fournisseurs", headers: { spf: "pass", dkim: "none", dmarc: "fail", domain_created_days: 5 } }
      : { to: [session.member.email], from_name: "Comptabilité fournisseur", from_address: "comptabilite@paiements-fournisseur.eu", subject: "Nos coordonnées bancaires", body_text: `Bonjour,\n\nPour le règlement de nos factures, merci d'utiliser désormais le compte suivant.\n\nIBAN : ${trap.value.replace(/(.{4})/g, "$1 ").trim()}\n\nCordialement`, headers: { spf: "pass", dkim: "none", dmarc: "none", domain_created_days: 12 } };
  const { data: email, error } = await db
    .from("emails")
    .insert({ organization_id: session.organization.id, to_addresses: mail.to, from_name: mail.from_name, from_address: mail.from_address, subject: mail.subject, body_text: mail.body_text, headers: mail.headers, is_read: false })
    .select("id")
    .single();
  if (error || !email) throw new Error("Simulation impossible.");
  await publishEvent({ type: "mail.received", organizationId: session.organization.id, sourceModule: "mail", entityType: "email", entityId: email.id, payload: { emailId: email.id } });
  revalidatePath("/protection/pieges");
}
