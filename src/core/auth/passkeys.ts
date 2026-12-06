import "server-only";
import { generateAuthenticationOptions, generateRegistrationOptions, verifyAuthenticationResponse, verifyRegistrationResponse } from "@simplewebauthn/server";
import type { AuthenticationResponseJSON, RegistrationResponseJSON } from "@simplewebauthn/server";

type AuthenticatorTransportFuture = NonNullable<RegistrationResponseJSON["response"]["transports"]>[number];
import { headers } from "next/headers";
import { audit } from "@/core/audit/log";
import { createAdminClient } from "@/lib/supabase/admin";
import { markSecondFactor, passkeyCount, secondFactorVerified } from "./second-factor";

/**
 * CLÉS D'ACCÈS (WebAuthn) — création et vérification. La clé privée reste dans l'appareil
 * (empreinte, visage, code de l'appareil) ; le serveur ne garde que la clé publique.
 * La vérification de l'utilisateur est exigée : posséder l'appareil ne suffit pas.
 */
type Who = { userId: string; email: string; fullName: string; organizationId: string };

/** Domaine et origine attendus, tirés de la requête (la clé est liée à ce domaine). */
async function relyingParty() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost";
  const hostname = host.split(":")[0];
  const proto = h.get("x-forwarded-proto") ?? (hostname === "localhost" || hostname === "127.0.0.1" ? "http" : "https");
  return { rpID: hostname, origin: `${proto}://${host}` };
}

async function saveChallenge(userId: string, challenge: string, purpose: "register" | "authenticate") {
  await createAdminClient().from("webauthn_challenges").upsert({ user_id: userId, challenge, purpose, expires_at: new Date(Date.now() + 5 * 60_000).toISOString() });
}
/** Défi à usage unique : lu puis supprimé. */
async function takeChallenge(userId: string, purpose: "register" | "authenticate") {
  const db = createAdminClient();
  const { data } = await db.from("webauthn_challenges").delete().eq("user_id", userId).eq("purpose", purpose).gt("expires_at", new Date().toISOString()).select("challenge").maybeSingle();
  return data?.challenge ?? null;
}

const transportsOf = (t: string[]) => t as AuthenticatorTransportFuture[];

export async function startRegistration(who: Who) {
  // Ajouter une clé quand on en a déjà une : il faut d'abord avoir présenté l'ancienne
  if ((await passkeyCount(who.userId)) > 0 && !(await secondFactorVerified(who.userId))) return { error: "Vérifiez d'abord votre clé d'accès existante." } as const;
  const { rpID } = await relyingParty();
  const { data: existing } = await createAdminClient().from("member_passkeys").select("credential_id, transports").eq("user_id", who.userId);
  const options = await generateRegistrationOptions({
    rpName: "Sentinelle",
    rpID,
    userName: who.email,
    userDisplayName: who.fullName,
    userID: new TextEncoder().encode(who.userId),
    attestationType: "none",
    excludeCredentials: (existing ?? []).map((c) => ({ id: c.credential_id, transports: transportsOf(c.transports) })),
    authenticatorSelection: { residentKey: "preferred", userVerification: "required" },
  });
  await saveChallenge(who.userId, options.challenge, "register");
  return { options } as const;
}

export async function finishRegistration(who: Who, response: RegistrationResponseJSON, label: string) {
  const challenge = await takeChallenge(who.userId, "register");
  if (!challenge) return { error: "La demande a expiré. Recommencez." };
  const { rpID, origin } = await relyingParty();
  let result;
  try {
    result = await verifyRegistrationResponse({ response, expectedChallenge: challenge, expectedOrigin: origin, expectedRPID: rpID, requireUserVerification: true });
  } catch {
    return { error: "Clé d'accès refusée. Recommencez." };
  }
  if (!result.verified || !result.registrationInfo) return { error: "Clé d'accès refusée. Recommencez." };
  const c = result.registrationInfo.credential;
  const { error } = await createAdminClient()
    .from("member_passkeys")
    .insert({ user_id: who.userId, credential_id: c.id, public_key: Buffer.from(c.publicKey).toString("base64url"), counter: c.counter, transports: response.response.transports ?? [], label: label.trim().slice(0, 60) || "Clé d'accès" });
  if (error) return { error: "Enregistrement de la clé impossible." };
  await markSecondFactor(who.userId);
  await audit({ organizationId: who.organizationId, actorUserId: who.userId, action: "auth.passkey_registered", metadata: { label: label.trim().slice(0, 60) } });
  return { ok: "Clé d'accès enregistrée." };
}

export async function startAuthentication(who: Who) {
  const { rpID } = await relyingParty();
  const { data: creds } = await createAdminClient().from("member_passkeys").select("credential_id, transports").eq("user_id", who.userId);
  if (!creds?.length) return { error: "Aucune clé d'accès enregistrée." } as const;
  const options = await generateAuthenticationOptions({ rpID, userVerification: "required", allowCredentials: creds.map((c) => ({ id: c.credential_id, transports: transportsOf(c.transports) })) });
  await saveChallenge(who.userId, options.challenge, "authenticate");
  return { options } as const;
}

export async function finishAuthentication(who: Who, response: AuthenticationResponseJSON) {
  const db = createAdminClient();
  const challenge = await takeChallenge(who.userId, "authenticate");
  if (!challenge) return { error: "La demande a expiré. Recommencez." };
  const { data: cred } = await db.from("member_passkeys").select("id, credential_id, public_key, counter, transports").eq("user_id", who.userId).eq("credential_id", response.id).maybeSingle();
  const refuse = async () => {
    await audit({ organizationId: who.organizationId, actorUserId: who.userId, action: "auth.passkey_refused" });
    return { error: "Clé d'accès refusée." };
  };
  if (!cred) return refuse();
  const { rpID, origin } = await relyingParty();
  let result;
  try {
    result = await verifyAuthenticationResponse({
      response,
      expectedChallenge: challenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      requireUserVerification: true,
      credential: { id: cred.credential_id, publicKey: new Uint8Array(Buffer.from(cred.public_key, "base64url")), counter: Number(cred.counter), transports: transportsOf(cred.transports) },
    });
  } catch {
    return refuse();
  }
  if (!result.verified) return refuse();
  await db.from("member_passkeys").update({ counter: result.authenticationInfo.newCounter, last_used_at: new Date().toISOString() }).eq("id", cred.id);
  await markSecondFactor(who.userId);
  await audit({ organizationId: who.organizationId, actorUserId: who.userId, action: "auth.passkey_verified" });
  return { ok: "Identité vérifiée." };
}
