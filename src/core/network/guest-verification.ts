import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { normalizeIban } from "@/lib/iban";
import { hashToken, newToken } from "./identity";

/**
 * CONFIRMATION SANS COMPTE (partenaire hors Réseau Sentinelle).
 *
 * Quand le tiers d'une alerte n'est pas membre du réseau mais qu'on connaît un
 * CONTACT DE CONFIANCE (fiche contact vérifiée de vive voix), Sentinelle lui envoie
 * un lien à usage unique, valable 48 h, par SMS ou par mail (simulé en démo).
 * Il répond « C'est bien nous » / « Ce n'est pas nous » sans créer de compte.
 *
 * Sécurité : on ne stocke que l'empreinte SHA-256 du jeton ; la page publique lit
 * la demande avec le client admin et n'en expose que le strict nécessaire.
 */

export const GUEST_TTL_HOURS = 48;
/** DÉMO : cookie qui garde le dernier lien envoyé (le jeton en clair n'est jamais stocké en base). */
export const GUEST_LINK_COOKIE = "sentinelle_guest_link";

/** DÉMO : lien envoyé pour une demande donnée, lu dans le cookie posé à l'envoi. */
export async function demoGuestLink(requestId: string): Promise<{ token: string; to: string; channel: GuestChannel } | null> {
  const { cookies } = await import("next/headers");
  const raw = (await cookies()).get(GUEST_LINK_COOKIE)?.value;
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as { id?: string; token?: string; to?: string; channel?: GuestChannel };
    return v.id === requestId && v.token && v.to && v.channel ? { token: v.token, to: v.to, channel: v.channel } : null;
  } catch {
    return null;
  }
}
export type GuestChannel = "sms" | "email";

export type GuestContact = {
  contactId: string;
  contactName: string;
  /** Canaux possibles, le premier est le canal conseillé. */
  channels: { channel: GuestChannel; masked: string }[];
};

const digits = (phone: string) => phone.replace(/[^\d+]/g, "");

/** Mobile français (06 / 07, ou +33 6 / +33 7) : seul cas où un SMS a du sens. */
export function isMobile(phone: string | null | undefined) {
  if (!phone) return false;
  const d = digits(phone);
  return /^0[67]\d{8}$/.test(d) || /^\+33[67]\d{8}$/.test(d);
}

/** 06 •• •• •• 07 */
export function maskPhone(phone: string) {
  const d = digits(phone).replace(/^\+33/, "0");
  return `${d.slice(0, 2)} •• •• •• ${d.slice(-2)}`;
}

/** s•••••@domaine.fr */
export function maskEmail(email: string) {
  const [local, domain] = email.split("@");
  return `${local.slice(0, 1)}•••••@${domain ?? ""}`;
}

/** Contact de confiance d'un tiers, joignable par SMS (mobile) ou par mail. */
export async function guestContactForCounterparty(counterpartyId: string): Promise<GuestContact | null> {
  const supabase = await createClient();
  const { data: contacts } = await supabase
    .from("contacts")
    .select("id, full_name, email, phone")
    .eq("counterparty_id", counterpartyId)
    .eq("is_verified", true)
    .order("created_at", { ascending: true });
  const list = (contacts ?? []).filter((c) => isMobile(c.phone) || c.email);
  // Priorité à une personne joignable sur mobile (le lien s'ouvre depuis un SMS).
  const best = list.find((c) => isMobile(c.phone)) ?? list[0];
  if (!best) return null;
  const channels: GuestContact["channels"] = [];
  if (isMobile(best.phone)) channels.push({ channel: "sms", masked: maskPhone(best.phone!) });
  if (best.email) channels.push({ channel: "email", masked: maskEmail(best.email) });
  return { contactId: best.id, contactName: best.full_name, channels };
}

/** Nouveau jeton à usage unique : le clair est renvoyé UNE fois, seule l'empreinte est stockée. */
export function newGuestToken() {
  const { token, hash } = newToken();
  const expiresAt = new Date(Date.now() + GUEST_TTL_HOURS * 3600_000).toISOString();
  return { token, hash, expiresAt };
}

const TOKEN_RE = /^[A-Za-z0-9_-]{20,64}$/;

/** IBAN masqué pour l'invité : pays et clé seulement (les 4 derniers servent de preuve). */
function maskForGuest(iban: string) {
  const n = normalizeIban(iban);
  return `${n.slice(0, 4)} •••• •••• •••• ${"•".repeat(4)}`;
}

/**
 * Vue publique d'une demande, à partir du jeton. Ne renvoie QUE : qui demande,
 * la question, l'IBAN masqué ou le domaine de l'expéditeur, la date.
 */
export async function guestRequestByToken(token: string) {
  if (!TOKEN_RE.test(token)) return null;
  const db = createAdminClient();
  const { data: req } = await db
    .from("verification_requests")
    .select("id, requester_org_id, question, context, status, created_at, guest_expires_at, responded_at")
    .eq("guest_token_hash", hashToken(token))
    .maybeSingle();
  if (!req) return null;
  const { data: requester } = await db.from("organizations").select("name, certification_level").eq("id", req.requester_org_id).single();
  const ctx = (req.context ?? {}) as Record<string, string | boolean | null>;
  const { verificationSecret } = await import("./verification");
  const secret = await verificationSecret(req.id);
  const iban = secret?.iban ?? null;
  const from = typeof ctx.from === "string" ? ctx.from : null;
  return {
    id: req.id,
    requesterName: requester?.name ?? "Une entreprise",
    requesterLevel: requester?.certification_level ?? 0,
    question: req.question,
    ibanMasked: iban ? maskForGuest(iban) : ctx.iban_country ? `${ctx.iban_country}•• •••• •••• •••• ••••` : null,
    needsIbanProof: Boolean(secret?.iban_last4),
    senderDomain: from?.includes("@") ? from.split("@")[1] : null,
    createdAt: req.created_at,
    status: req.status as "pending" | "confirmed" | "denied" | "expired",
    expired: req.status === "expired" || (req.status === "pending" && !!req.guest_expires_at && new Date(req.guest_expires_at) < new Date()),
  };
}

export type GuestAnswerResult = { ok: true; requestId: string; requesterOrgId: string } | { ok: false; error: string };

/**
 * Enregistre la réponse de l'invité. USAGE UNIQUE : la mise à jour n'aboutit que si
 * la demande est encore « en attente » et non expirée (condition atomique en base).
 */
export async function answerGuestRequest(token: string, verdict: "confirmed" | "denied", note: string | null, ibanLast4: string | null): Promise<GuestAnswerResult> {
  if (!TOKEN_RE.test(token)) return { ok: false, error: "Lien invalide." };
  const db = createAdminClient();
  const hash = hashToken(token);
  const { data: req } = await db.from("verification_requests").select("id, requester_org_id, status, context, guest_expires_at").eq("guest_token_hash", hash).maybeSingle();
  if (!req) return { ok: false, error: "Lien invalide." };
  if (req.status === "expired") return { ok: false, error: "Ce lien a expiré." };
  if (req.status !== "pending") return { ok: false, error: "Ce lien a déjà été utilisé." };
  if (!req.guest_expires_at || new Date(req.guest_expires_at) < new Date()) {
    await db.from("verification_requests").update({ status: "expired" }).eq("id", req.id).eq("status", "pending");
    return { ok: false, error: "Ce lien a expiré." };
  }
  // Comme pour un membre : confirmer un IBAN exige d'en connaître les 4 derniers caractères (rangés hors de `context`).
  // Au plus 5 essais par demande (compteur partagé en base, table rate_limits) : au 5e échec, la demande expire.
  const { ibanProofMatches } = await import("./verification");
  if (verdict === "confirmed" && !(await ibanProofMatches(req.id, ibanLast4))) {
    const { isLimited } = await import("@/core/security/rate-limit");
    if (await isLimited("guestConfirmRequest", req.id)) {
      await db.from("verification_requests").update({ status: "expired" }).eq("id", req.id).eq("status", "pending");
      return { ok: false, error: "Trop d'essais : ce lien a expiré. En cas de doute, appelez votre client à un numéro que vous connaissez." };
    }
    return { ok: false, error: "Les 4 derniers caractères ne correspondent pas à ce compte. En cas de doute, répondez « Ce n'est pas nous »." };
  }

  const { data: updated } = await db
    .from("verification_requests")
    .update({ status: verdict, responded_at: new Date().toISOString(), response_note: note || null })
    .eq("id", req.id)
    .eq("status", "pending")
    .gt("guest_expires_at", new Date().toISOString())
    .select("id")
    .maybeSingle();
  if (!updated) return { ok: false, error: "Ce lien a déjà été utilisé." };
  return { ok: true, requestId: req.id, requesterOrgId: req.requester_org_id };
}
