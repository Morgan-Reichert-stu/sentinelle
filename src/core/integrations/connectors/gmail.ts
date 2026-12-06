import type { Connector } from "../connector";

/**
 * CONNECTEUR GMAIL / GOOGLE WORKSPACE — lecture seule (portée `gmail.readonly`).
 * Traduit un message de l'API Gmail vers le modèle pivot « email ». Logique pure : aucun appel réseau ici.
 * Le contenu du mail est une donnée non fiable : il est seulement copié, jamais interprété.
 */
export type GmailPart = { mimeType?: string; filename?: string; body?: { data?: string; size?: number }; parts?: GmailPart[] };
export type GmailMessage = { id: string; internalDate?: string; labelIds?: string[]; payload?: GmailPart & { headers?: { name: string; value: string }[] } };

const decode = (data?: string) => (data ? Buffer.from(data, "base64url").toString("utf8") : "");

function findPart(part: GmailPart | undefined, mime: string): string {
  if (!part) return "";
  if (part.mimeType === mime && !part.filename && part.body?.data) return decode(part.body.data);
  for (const p of part.parts ?? []) {
    const found = findPart(p, mime);
    if (found) return found;
  }
  return "";
}

/** HTML → texte : balises, scripts et styles retirés ; l'adresse réelle des liens est gardée (utile à l'analyse). */
export function htmlToText(html: string) {
  return html
    .replace(/<(script|style|head)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<a\b[^>]*href=["']?([^"'\s>]+)[^>]*>([\s\S]*?)<\/a>/gi, "$2 ($1)")
    .replace(/<(br|\/p|\/div|\/tr|\/li|\/h[1-6])\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n\s*\n+/g, "\n\n")
    .trim();
}

/** « Élodie Faure <elodie@trr.fr> » → nom + adresse. */
export function parseAddress(raw: string | undefined) {
  if (!raw) return null;
  const m = raw.match(/^\s*(?:"?([^"<]*?)"?\s*)?<([^<>\s]+@[^<>\s]+)>\s*$/) ?? raw.match(/^\s*()([^<>\s,]+@[^<>\s,]+)\s*$/);
  if (!m) return null;
  return { name: m[1]?.trim() || undefined, address: m[2].toLowerCase() };
}

/** Résultats SPF / DKIM / DMARC posés par le serveur de réception (en-tête Authentication-Results). */
export function authResults(value: string | undefined) {
  const pick = (k: string) => value?.match(new RegExp(`\\b${k}=([a-z]+)`, "i"))?.[1]?.toLowerCase() ?? "none";
  return { spf: pick("spf"), dkim: pick("dkim"), dmarc: pick("dmarc") };
}

export const gmail: Connector<GmailMessage> = {
  id: "gmail",
  name: "Google Workspace / Gmail",
  auth: "oauth2",
  capabilities: ["emails"],
  toPivot(raw) {
    const headers = raw.payload?.headers ?? [];
    const h = (name: string) => headers.find((x) => x.name.toLowerCase() === name.toLowerCase())?.value;
    const from = parseAddress(h("From"));
    if (!from || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(from.address)) return null;
    // Mails envoyés par la personne elle-même, brouillons, indésirables : ignorés
    if (raw.labelIds?.some((l) => ["SENT", "DRAFT", "SPAM", "TRASH"].includes(l))) return null;
    const replyTo = parseAddress(h("Reply-To"));
    const to = (h("To") ?? "").split(",").map((a) => parseAddress(a)?.address).filter((a): a is string => !!a && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(a)).slice(0, 20);
    const body = findPart(raw.payload, "text/plain") || htmlToText(findPart(raw.payload, "text/html"));
    const ms = Number(raw.internalDate);
    return {
      kind: "email",
      externalId: raw.id,
      fromName: from.name?.slice(0, 200),
      fromAddress: from.address,
      replyTo: replyTo && replyTo.address !== from.address ? replyTo.address : undefined,
      to,
      subject: (h("Subject") ?? "(sans objet)").slice(0, 500),
      body: body.slice(0, 50_000),
      receivedAt: Number.isFinite(ms) && ms > 0 ? new Date(ms).toISOString() : undefined,
      headers: authResults(h("Authentication-Results")),
    };
  },
};
