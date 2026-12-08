import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { headers } from "next/headers";
import { ipFrom, trip } from "./shield";

/**
 * DÉTECTION DES ROBOTS PAR LE RYTHME, sans rien demander à l'humain.
 * Signaux combinés à l'envoi d'un formulaire sensible :
 *  - ticket signé par le serveur à l'affichage du formulaire : trop rapide (< minimum humain) ou trop vieux = suspect ;
 *  - champ piège invisible pour un humain (hors écran, ignoré par les lecteurs d'écran et la tabulation) : rempli = robot ;
 *  - activité réelle sur la page (clavier, souris, toucher) : absente + envoi éclair = robot.
 * Un robot détecté reçoit une réponse « réussie » sans effet (il croit avoir réussi) et son réseau est noté.
 */

const SECRET = () => process.env.SUPABASE_SERVICE_ROLE_KEY ?? "local-humanity";
const sign = (v: string) => createHmac("sha256", `humanity:${SECRET()}`).update(v).digest("base64url");

/** Délai minimal humain, en millisecondes, par formulaire. */
const MIN_MS: Record<string, number> = { "login-code": 1200, "login-password": 1500, "partner-code": 2500, "client-code": 1500, waitlist: 2500, contact: 3000, "community-report": 3000 };
const MAX_MS = 2 * 60 * 60 * 1000;

export function issueFormTicket(formId: string): string {
  const v = `${formId}.${Date.now()}`;
  return `${v}.${sign(v)}`;
}

export type HumanVerdict = { bot: boolean; reasons: string[]; elapsedMs: number | null };

export async function assessHuman(fd: FormData, formId: string): Promise<HumanVerdict> {
  const reasons: string[] = [];
  if (String(fd.get("website_url") ?? "") !== "") reasons.push("champ piège rempli");

  let elapsedMs: number | null = null;
  const ticket = String(fd.get("hc_ticket") ?? "");
  const [id, ts, sig] = ticket.split(".");
  const expected = id && ts ? sign(`${id}.${ts}`) : "";
  const valid = !!sig && sig.length === expected.length && timingSafeEqual(Buffer.from(sig), Buffer.from(expected)) && id === formId;
  if (!valid) reasons.push("ticket absent ou invalide");
  else {
    elapsedMs = Date.now() - Number(ts);
    if (elapsedMs < (MIN_MS[formId] ?? 1000)) reasons.push(`envoi trop rapide (${elapsedMs} ms)`);
    if (elapsedMs > MAX_MS) reasons.push("formulaire trop ancien");
  }
  const activity = Number(fd.get("hc_activity") ?? 0);
  if (activity === 0 && elapsedMs !== null && elapsedMs < 4000) reasons.push("aucune activité humaine");

  // Un ticket trop ancien seul n'est pas un robot (onglet resté ouvert) : on ne le compte pas.
  const decisive = reasons.filter((r) => r !== "formulaire trop ancien");
  const bot = decisive.length >= 2 || decisive.includes("champ piège rempli");
  if (bot) {
    const h = await headers();
    await trip(ipFrom(h), "bot_form", `/form/${formId}`, { reasons, elapsedMs, activity }, 0);
  }
  return { bot, reasons, elapsedMs };
}
