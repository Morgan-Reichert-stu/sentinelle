import "server-only";
import { createHash, randomBytes, randomInt } from "node:crypto";
import { normalizeIban } from "@/lib/iban";

// Règle du SIREN partagée avec le client (inscription) : voir @/lib/siren.
export { isValidSiren, normalizeSiren } from "@/lib/siren";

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
export const newCode = () => String(randomInt(100000, 1000000));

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
