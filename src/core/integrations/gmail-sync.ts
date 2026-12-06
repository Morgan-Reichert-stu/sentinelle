import "server-only";
import { audit } from "@/core/audit/log";
import { env } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { gmail, type GmailMessage } from "./connectors/gmail";
import { ingest } from "./ingest";
import { pivotRecord } from "./pivot";
import { seal, unseal } from "./secrets";

/**
 * GMAIL — connexion (OAuth 2, lecture seule) et synchronisation de la boîte de réception.
 * Le jeton de rafraîchissement est chiffré en base (table integration_secrets, serveur seulement).
 * Chaque mail passe par l'ingestion commune : même analyse qu'un mail simulé, sans doublon.
 */
const PROVIDER = "gmail";
const SCOPE = "https://www.googleapis.com/auth/gmail.readonly";
const MAX_PER_SYNC = 25;

export const gmailConfigured = () => !!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);

export function gmailAuthUrl(redirectUri: string, state: string) {
  const p = new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, redirect_uri: redirectUri, response_type: "code", scope: SCOPE, access_type: "offline", prompt: "consent", include_granted_scopes: "false", state });
  return `https://accounts.google.com/o/oauth2/v2/auth?${p}`;
}

async function token(params: Record<string, string>) {
  const res = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, ...params }), signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`Google a refusé la demande (${res.status}).`);
  return (await res.json()) as { access_token: string; refresh_token?: string; scope?: string };
}

async function api<T>(accessToken: string, path: string): Promise<T> {
  const res = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/${path}`, { headers: { authorization: `Bearer ${accessToken}` }, signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`Gmail indisponible (${res.status}).`);
  return (await res.json()) as T;
}

/** Fin du parcours d'autorisation : échange le code, garde le jeton chiffré, active le connecteur. */
export async function connectGmail(input: { organizationId: string; memberId: string; userId: string; code: string; redirectUri: string }) {
  const t = await token({ code: input.code, redirect_uri: input.redirectUri, grant_type: "authorization_code" });
  if (!t.refresh_token) throw new Error("Google n'a pas fourni d'accès durable. Recommencez l'autorisation.");
  if (!t.scope?.split(" ").includes(SCOPE)) throw new Error("La lecture des mails n'a pas été autorisée.");
  const profile = await api<{ emailAddress: string }>(t.access_token, "profile");
  const db = createAdminClient();
  const { error } = await db.from("integration_secrets").upsert({ organization_id: input.organizationId, provider: PROVIDER, ciphertext: seal(t.refresh_token), account_email: profile.emailAddress, connected_by: input.memberId, created_at: new Date().toISOString() });
  if (error) throw new Error("Enregistrement de l'accès impossible.");
  await db.from("integrations").upsert({ organization_id: input.organizationId, provider: PROVIDER, status: "active", settings: { account: profile.emailAddress, scope: "lecture seule" }, last_error: null }, { onConflict: "organization_id,provider" });
  await audit({ organizationId: input.organizationId, actorUserId: input.userId, action: "integration.connected", entityType: "integration", metadata: { provider: PROVIDER } });
  return profile.emailAddress;
}

export async function disconnectGmail(organizationId: string, userId: string) {
  const db = createAdminClient();
  const { data: secret } = await db.from("integration_secrets").select("ciphertext").eq("organization_id", organizationId).eq("provider", PROVIDER).maybeSingle();
  if (secret) {
    // Révocation chez Google : l'accès est retiré à la source, pas seulement oublié ici
    await fetch("https://oauth2.googleapis.com/revoke", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ token: unseal(secret.ciphertext) }), signal: AbortSignal.timeout(10_000) }).catch(() => null);
  }
  await db.from("integration_secrets").delete().eq("organization_id", organizationId).eq("provider", PROVIDER);
  await db.from("integrations").delete().eq("organization_id", organizationId).eq("provider", PROVIDER);
  await audit({ organizationId, actorUserId: userId, action: "integration.disconnected", entityType: "integration", metadata: { provider: PROVIDER } });
}

/** Lit les nouveaux mails de la boîte de réception et les envoie à l'analyse. Rejouable sans doublon. */
export async function syncGmail(organizationId: string) {
  const db = createAdminClient();
  const { data: secret } = await db.from("integration_secrets").select("ciphertext").eq("organization_id", organizationId).eq("provider", PROVIDER).maybeSingle();
  if (!secret) return { error: "Gmail n'est pas connecté." } as const;
  const { data: integration } = await db.from("integrations").select("last_sync_at").eq("organization_id", organizationId).eq("provider", PROVIDER).maybeSingle();
  try {
    const { access_token } = await token({ refresh_token: unseal(secret.ciphertext), grant_type: "refresh_token" });
    // Première fois : 2 derniers jours. Ensuite : depuis la dernière synchronisation (marge d'une heure).
    const since = integration?.last_sync_at ? Math.floor(new Date(integration.last_sync_at).getTime() / 1000) - 3600 : Math.floor(Date.now() / 1000) - 2 * 86_400;
    const q = encodeURIComponent(`in:inbox -category:promotions -category:social after:${since}`);
    const list = await api<{ messages?: { id: string }[] }>(access_token, `messages?maxResults=${MAX_PER_SYNC}&q=${q}`);
    let created = 0, duplicates = 0, ignored = 0;
    // Du plus ancien au plus récent
    for (const { id } of (list.messages ?? []).reverse()) {
      const message = await api<GmailMessage>(access_token, `messages/${encodeURIComponent(id)}?format=full`);
      const parsed = pivotRecord.safeParse(gmail.toPivot(message));
      if (!parsed.success) { ignored++; continue; }
      const result = await ingest(organizationId, PROVIDER, parsed.data);
      if (result.status === "created") created++;
      else if (result.status === "duplicate") duplicates++;
      else ignored++;
    }
    await db.from("integrations").update({ status: "active", last_sync_at: new Date().toISOString(), last_error: null }).eq("organization_id", organizationId).eq("provider", PROVIDER);
    return { created, duplicates, ignored } as const;
  } catch (e) {
    const message = (e as Error).message.slice(0, 200);
    await db.from("integrations").update({ status: "error", last_error: message }).eq("organization_id", organizationId).eq("provider", PROVIDER);
    return { error: message } as const;
  }
}

/** Toutes les entreprises ayant connecté Gmail (tâche planifiée). */
export async function syncAllGmail() {
  const { data } = await createAdminClient().from("integration_secrets").select("organization_id").eq("provider", PROVIDER);
  let created = 0, failed = 0;
  for (const row of data ?? []) {
    const r = await syncGmail(row.organization_id);
    if ("error" in r) failed++;
    else created += r.created;
  }
  return { mailboxes: data?.length ?? 0, created, failed };
}
