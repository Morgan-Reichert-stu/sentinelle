import "server-only";
import { randomBytes } from "node:crypto";
import QRCode from "qrcode";
import { hashToken } from "@/core/network/identity";
import { createAdminClient } from "@/lib/supabase/admin";
import { env } from "@/lib/env";
import { currentDeviceHash } from "./devices";

/**
 * TÉLÉPHONE DE CONFIANCE PAR QR CODE (sans SMS ni fournisseur) :
 *  1. l'ordinateur affiche un QR code (lien à usage unique, 10 minutes) ;
 *  2. le téléphone l'ouvre et se connecte AU MÊME COMPTE (code mail, double authentification) ;
 *  3. il confirme : cet appareil devient le téléphone de confiance (il validera les actions sensibles).
 * Seule l'empreinte du jeton est stockée.
 */
export async function createPhoneLink(userId: string, memberId: string) {
  const token = randomBytes(24).toString("base64url");
  const db = createAdminClient();
  const { data } = await db
    .from("device_links")
    .insert({ user_id: userId, member_id: memberId, token_hash: hashToken(token), expires_at: new Date(Date.now() + 10 * 60_000).toISOString() })
    .select("id")
    .single();
  // Adresse officielle uniquement : jamais un hôte tiré des en-têtes de la requête
  const url = `${env.APP_URL.replace(/\/$/, "")}/appareil/${token}`;
  const svg = await QRCode.toString(url, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#0b1f4d", light: "#ffffff" } });
  return { id: data!.id, url, svg };
}

export async function phoneLinkStatus(userId: string, id: string) {
  const { data } = await createAdminClient().from("device_links").select("used_at, expires_at").eq("id", id).eq("user_id", userId).maybeSingle();
  if (!data) return "unknown" as const;
  if (data.used_at) return "linked" as const;
  return new Date(data.expires_at) < new Date() ? ("expired" as const) : ("pending" as const);
}

/** Vérifie un jeton ouvert sur le téléphone (sans le consommer). */
export async function readPhoneLink(token: string, userId: string) {
  const { data } = await createAdminClient().from("device_links").select("id, user_id, member_id, expires_at, used_at").eq("token_hash", hashToken(token)).maybeSingle();
  if (!data) return { error: "Lien inconnu. Affichez un nouveau QR code sur votre ordinateur." } as const;
  if (data.user_id !== userId) return { error: "Ce lien a été créé pour un autre compte. Connectez-vous sur ce téléphone avec la même adresse que sur l'ordinateur." } as const;
  if (data.used_at) return { error: "Ce lien a déjà servi." } as const;
  if (new Date(data.expires_at) < new Date()) return { error: "Lien expiré (10 minutes). Affichez un nouveau QR code sur votre ordinateur." } as const;
  return { link: data } as const;
}

/** Le téléphone confirme : il devient LE téléphone de confiance du compte (les anciens perdent ce rôle). */
export async function confirmPhoneLink(token: string, userId: string) {
  const r = await readPhoneLink(token, userId);
  if ("error" in r) return { error: r.error } as const;
  const db = createAdminClient();
  const deviceHash = await currentDeviceHash(true);
  const { data: device } = await db.from("user_devices").select("id, label").eq("user_id", userId).eq("device_hash", deviceHash!).is("revoked_at", null).maybeSingle();
  if (!device) return { error: "Appareil non reconnu : reconnectez-vous sur ce téléphone, puis rouvrez le lien." } as const;
  const now = new Date().toISOString();
  const { data: used } = await db.from("device_links").update({ used_at: now, device_id: device.id }).eq("id", r.link.id).is("used_at", null).select("id").maybeSingle();
  if (!used) return { error: "Ce lien a déjà servi." } as const;
  await db.from("user_devices").update({ trusted_phone: false }).eq("user_id", userId);
  await db.from("user_devices").update({ trusted_phone: true }).eq("id", device.id);
  await db.from("organization_members").update({ phone_verified_at: now, phone_method: "device" }).eq("id", r.link.member_id);
  return { ok: true, label: device.label, memberId: r.link.member_id } as const;
}
