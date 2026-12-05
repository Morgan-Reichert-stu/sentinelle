import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { normalizeIban } from "@/lib/iban";

/** SIREN : 9 chiffres, clé de Luhn (comme les numéros de carte). */
export function isValidSiren(raw: string): boolean {
  const s = raw.replace(/\s/g, "");
  if (!/^\d{9}$/.test(s)) return false;
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    let d = Number(s[8 - i]);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return sum % 10 === 0;
}

export const normalizeSiren = (raw: string) => raw.replace(/\s/g, "");

export function normalizeChannel(kind: "domain" | "iban" | "contact", raw: string) {
  if (kind === "domain") return raw.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, "");
  if (kind === "iban") return normalizeIban(raw);
  return raw.replace(/[^\d+]/g, "").replace(/^0/, "+33");
}

/** Empreinte utilisée pour comparer des canaux sans les exposer. */
export function channelHash(kind: "domain" | "iban" | "contact", raw: string) {
  return createHash("sha256").update(`${kind}:${normalizeChannel(kind, raw)}`).digest("hex");
}

/** Jeton d'invitation : on renvoie le jeton en clair UNE fois, on ne stocke que son empreinte. */
export function newToken() {
  const token = randomBytes(24).toString("base64url");
  return { token, hash: hashToken(token) };
}
export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

/** Code à 6 chiffres (preuve DNS / SMS). */
export const newCode = () => String(Math.floor(100000 + Math.random() * 900000));

export function slugify(name: string) {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, "et")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
}
