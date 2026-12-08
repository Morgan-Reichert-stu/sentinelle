import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { clientIp } from "@/core/security/client-ip";
import { safeNext } from "@/lib/safe-next";
import { staffDb } from "./db";
import { can, STAFF_ROLES, type StaffPermission, type StaffRole } from "./permissions";

/**
 * ACCÈS DE L'ÉQUIPE SENTINELLE (console /admin) — « zéro confiance ».
 * À chaque requête (page ou action) on revérifie, depuis la base et le jeton vérifié par Supabase Auth :
 *  1. la session (getUser : appel vérifié, pas un simple cookie) ;
 *  2. l'adresse IP si STAFF_IP_ALLOWLIST est défini (préfixes séparés par des virgules ; vide = désactivé),
 *     puis les préfixes propres au membre (staff_members.allowed_ip_prefixes) et l'expiration d'un accès d'urgence ;
 *  3. l'appartenance à l'équipe (table staff_members, client admin) — sinon 404 : l'existence de la console n'est jamais révélée ;
 *  4. la double authentification (aal2) ;
 *  5. l'inactivité : plus de 30 min sans activité ni code TOTP → nouveau code demandé (/admin/reprise) ;
 *  6. le droit demandé (matrice src/core/staff/permissions.ts).
 */
export const IDLE_MS = 30 * 60_000;
export const STEP_UP_MS = 5 * 60_000;

export type Staff = { userId: string; email: string; role: StaffRole; lastSeen: string | null; stepUpAt: string | null };

type Outcome =
  | { ok: true; staff: Staff }
  | { ok: false; reason: "hidden" | "aal2" | "enroll" | "idle" | "forbidden" };

function ipAllowed(ip: string): boolean {
  const list = (process.env.STAFF_IP_ALLOWLIST ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  if (list.length === 0) return true;
  return list.some((prefix) => ip.startsWith(prefix));
}

type MemberLimits = { allowed_ip_prefixes: string[] | null; expires_at: string | null };

/** Accès d'urgence expiré, ou IP hors des préfixes autorisés pour ce membre (liste vide = pas de restriction). */
function memberLimitsOk(l: MemberLimits, ip: string): boolean {
  if (l.expires_at && new Date(l.expires_at).getTime() <= Date.now()) return false;
  const prefixes = (l.allowed_ip_prefixes ?? []).map((p) => p.trim()).filter(Boolean);
  return prefixes.length === 0 || prefixes.some((p) => ip.startsWith(p));
}

/** Dernier code TOTP de la session (revendication « amr » du jeton vérifié), en millisecondes. */
async function lastTotpAt(supabase: Awaited<ReturnType<typeof createClient>>): Promise<number> {
  const { data } = await supabase.auth.getClaims();
  const amr = (data?.claims as { amr?: { method: string; timestamp: number }[] } | undefined)?.amr ?? [];
  const totp = amr.filter((a) => a.method === "totp" || a.method === "mfa/totp").map((a) => a.timestamp * 1000);
  return totp.length ? Math.max(...totp) : 0;
}

/** Contrôle complet, mis en cache pour la requête (plusieurs appels dans un même rendu = une seule vérification). */
const check = cache(async (skipIdle: boolean): Promise<Outcome> => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, reason: "hidden" };
  const ip = await clientIp();
  if (!ipAllowed(ip)) return { ok: false, reason: "hidden" };

  const db = staffDb();
  // Restrictions propres au membre (migration 0037) lues à part : si les colonnes n'existent pas encore, l'erreur
  // est ignorée et le comportement reste celui d'avant (aucune restriction).
  const [{ data: row }, limits] = await Promise.all([
    db.from("staff_members").select("role, last_seen, step_up_at").eq("user_id", user.id).maybeSingle(),
    db.from("staff_members").select("allowed_ip_prefixes, expires_at").eq("user_id", user.id).maybeSingle(),
  ]);
  if (!row || !STAFF_ROLES.includes(row.role)) return { ok: false, reason: "hidden" };
  if (!limits.error && limits.data && !memberLimitsOk(limits.data as MemberLimits, ip)) return { ok: false, reason: "hidden" };

  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal?.currentLevel !== "aal2") return { ok: false, reason: aal?.nextLevel === "aal2" ? "aal2" : "enroll" };

  const now = Date.now();
  const seen = Math.max(row.last_seen ? new Date(row.last_seen).getTime() : 0, await lastTotpAt(supabase));
  if (!skipIdle && now - seen > IDLE_MS) return { ok: false, reason: "idle" };

  // Activité notée au plus une fois par minute
  if (!row.last_seen || now - new Date(row.last_seen).getTime() > 60_000) {
    await db.from("staff_members").update({ last_seen: new Date(now).toISOString() }).eq("user_id", user.id);
  }
  return { ok: true, staff: { userId: user.id, email: user.email ?? "", role: row.role as StaffRole, lastSeen: row.last_seen, stepUpAt: row.step_up_at } };
});

/**
 * Pages de la console : exige un membre de l'équipe avec le droit demandé.
 * Non-membre (ou IP hors liste) → 404. Sans aal2 → /login/2fa (ou activation de la double authentification).
 * Inactif depuis 30 min → /admin/reprise. Droit insuffisant → 404 aussi (on ne révèle pas les pages réservées).
 */
export async function requireStaff(permission: StaffPermission = "overview.read", path = "/admin", opts: { skipIdle?: boolean } = {}): Promise<Staff> {
  const next = safeNext(path);
  const r = await check(opts.skipIdle ?? false);
  if (r.ok) {
    if (!can(r.staff.role, permission)) notFound();
    return r.staff;
  }
  switch (r.reason) {
    case "aal2":
      redirect(`/login/2fa?next=${encodeURIComponent(next)}`);
    case "enroll":
      redirect("/admin-activation");
    case "idle":
      redirect(`/admin/reprise?next=${encodeURIComponent(next)}`);
    default:
      notFound();
  }
}

/** Variante sans redirection, pour les actions serveur et les routes. */
export async function staffOrError(permission: StaffPermission): Promise<{ staff: Staff } | { error: string }> {
  const r = await check(false);
  if (!r.ok) {
    const msg = {
      hidden: "Action impossible.",
      aal2: "Confirmez d'abord votre code de double authentification.",
      enroll: "Activez la double authentification pour utiliser la console.",
      idle: "Session inactive depuis plus de 30 minutes : rechargez la page et saisissez un nouveau code.",
      forbidden: "Droit insuffisant.",
    }[r.reason];
    return { error: msg };
  }
  if (!can(r.staff.role, permission)) return { error: "Droit insuffisant pour cette action." };
  return { staff: r.staff };
}

/** Reprise après inactivité (/admin/reprise) : tous les contrôles sauf l'inactivité. */
export async function staffForReauth(): Promise<Staff | null> {
  const r = await check(true);
  return r.ok ? r.staff : null;
}

export type StaffTarget = { type: string; id?: string | null };

/** Journal de l'équipe (ajout seul). `detail` : avant / après, motif… jamais de secret ni d'IBAN complet. */
export async function logStaff(action: string, target: StaffTarget | null, detail: Record<string, unknown> = {}, staffUserId?: string) {
  let uid = staffUserId;
  if (!uid) {
    const r = await check(true);
    uid = r.ok ? r.staff.userId : undefined;
  }
  const { error } = await staffDb()
    .from("staff_audit")
    .insert({ staff_user_id: uid ?? null, action, target_type: target?.type ?? null, target_id: target?.id ?? null, detail });
  if (error) console.error("[staff-audit] échec d'écriture", error.message);
}

/** Code TOTP redemandé récemment (actions à fort impact) ? */
export function hasFreshStepUp(staff: Staff): boolean {
  return !!staff.stepUpAt && Date.now() - new Date(staff.stepUpAt).getTime() < STEP_UP_MS;
}

/** Vérifie un nouveau code TOTP (comme /login/2fa) et note l'heure de la confirmation. */
export async function verifyStepUp(staff: Staff, code: string): Promise<string | null> {
  const clean = code.replace(/\s/g, "");
  if (!/^\d{6}$/.test(clean)) return "Le code contient 6 chiffres.";
  if (await staffLimited(`totp:${staff.userId}`, 8, 600)) return "Trop d'essais. Patientez quelques minutes.";
  const supabase = await createClient();
  const { data: factors } = await supabase.auth.mfa.listFactors();
  const factor = factors?.totp?.[0];
  if (!factor) return "Aucune application d'authentification enregistrée.";
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code: clean });
  if (error) return "Code incorrect. Utilisez le code affiché en ce moment dans votre application.";
  const now = new Date().toISOString();
  await staffDb().from("staff_members").update({ step_up_at: now, last_seen: now }).eq("user_id", staff.userId);
  staff.stepUpAt = now;
  staff.lastSeen = now;
  await logStaff("staff.step_up", { type: "staff", id: staff.userId }, {}, staff.userId);
  return null;
}

/** Limite d'usage de la console (table rate_limits partagée, clé propre à l'équipe). Base indisponible = limité. */
export async function staffLimited(id: string, max: number, windowSec: number): Promise<boolean> {
  const { data, error } = await staffDb().rpc("hit_rate_limit", { p_key: `staff:${id}`, p_window_seconds: windowSec, p_max: max });
  if (error) return true;
  return data === true;
}

// -----------------------------------------------------------------------------
// Enveloppe des actions serveur de la console
// -----------------------------------------------------------------------------
export type StaffActionResult = { ok: boolean; message: string; stepUp?: boolean } | undefined;

type ActionOptions = { permission: StaffPermission; stepUp?: boolean };

/**
 * Exécute une action de la console : droits revérifiés, limite d'usage (30 actions / min), code TOTP frais si
 * l'action est à fort impact (< 5 min ; sinon le formulaire redemande le code, champ « totp »).
 * `fn` renvoie le message de succès ; une exception devient un message d'échec.
 */
export async function runStaffAction(
  form: FormData,
  opts: ActionOptions,
  fn: (staff: Staff) => Promise<string>,
): Promise<StaffActionResult> {
  const g = await staffOrError(opts.permission);
  if ("error" in g) return { ok: false, message: g.error };
  const staff = g.staff;
  if (await staffLimited(`action:${staff.userId}`, 30, 60)) return { ok: false, message: "Trop d'actions en peu de temps. Patientez une minute." };
  if (opts.stepUp && !hasFreshStepUp(staff)) {
    const code = String(form.get("totp") ?? "");
    if (!code) return { ok: false, stepUp: true, message: "Action sensible : saisissez un nouveau code de votre application d'authentification." };
    const err = await verifyStepUp(staff, code);
    if (err) return { ok: false, stepUp: true, message: err };
  }
  try {
    return { ok: true, message: await fn(staff) };
  } catch (e) {
    const message = e instanceof StaffError ? e.message : "L'action n'a pas abouti. Réessayez.";
    if (!(e instanceof StaffError)) console.error("[staff] action", e instanceof Error ? e.message : e);
    return { ok: false, message };
  }
}

/** Erreur dont le message (en français) peut être montré tel quel. */
export class StaffError extends Error {}
