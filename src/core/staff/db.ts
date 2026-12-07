import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Client admin NON typé pour les tables de la console d'équipe (migration 0031), absentes des types générés
 * tant que `pnpm db:types` n'a pas été relancé. À n'utiliser qu'APRÈS requireStaff() / runStaffAction().
 */
export const staffDb = () => createAdminClient() as unknown as SupabaseClient;

/** Masque une adresse : on garde le domaine (utile pour voir l'entreprise), jamais la personne. */
export function maskEmail(email: string | null | undefined): string {
  if (!email) return "—";
  const at = email.lastIndexOf("@");
  return at < 0 ? "•••" : `•••${email.slice(at)}`;
}

/** IBAN réduit aux 4 derniers caractères. Jamais d'IBAN complet dans la console. */
export function ibanTail(value: string | null | undefined): string {
  if (!value) return "—";
  const v = value.replace(/\s/g, "");
  return `•••• ${v.slice(-4)}`;
}

/** Numéro de téléphone réduit aux 2 derniers chiffres. */
export function phoneTail(value: string | null | undefined): string {
  if (!value) return "—";
  const d = value.replace(/\D/g, "");
  return `•• •• •• •• ${d.slice(-2)}`;
}

export const PAGE_SIZE = 50;

/** Numéro de page lu dans l'adresse (1 par défaut, borné). */
export function pageOf(p: string | string[] | undefined): number {
  const n = Number(Array.isArray(p) ? p[0] : p);
  return Number.isInteger(n) && n >= 1 && n <= 10_000 ? n : 1;
}

export const fmtDate = (d: string | null | undefined) =>
  d ? new Date(d).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short", timeZone: "Europe/Paris" }) : "—";

export const isUuid = (s: unknown): s is string => typeof s === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);

/** Heure courante (pages serveur rendues à chaque requête : pas d'instabilité de rendu). */
export const nowMs = () => Date.now();
