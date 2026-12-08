import "server-only";
import { audit } from "@/core/audit/log";
import { channelHash, hashToken, newCode, newToken, normalizeChannel } from "@/core/network/identity";
import { recomputeLevel } from "@/core/network/registry";
import { domainCertificationRefusal } from "@/core/network/trust-rules";
import { getJson } from "@/core/lookups/cache";
import { sendMail } from "@/core/security/mailer";
import { FREE_EMAIL_PROVIDERS } from "@/ai/tools/lib/strings";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { env } from "@/lib/env";

/**
 * PREUVE DE DOMAINE SANS MANIPULATION TECHNIQUE (installation des TPE).
 * Cascade, de la plus simple à la plus technique :
 *  1. Titulaire officiel (.fr) : l'annuaire public de l'AFNIC publie le nom des titulaires « personne morale ».
 *     Il est comparé au nom de l'entreprise ATTESTÉE par son partenaire. Garde-fous : seulement le domaine de
 *     l'adresse du dirigeant donnée par le partenaire (le titulaire n'est pas vérifié par l'AFNIC : un fraudeur
 *     pourrait déposer un domaine au nom d'une autre entreprise, mais ne choisit pas l'adresse attestée),
 *     domaine de plus de 90 jours, ni sosie ni déjà certifié ailleurs.
 *  2. Boîte réservée : lien de confirmation envoyé à admin@ / postmaster@ / webmaster@ / hostmaster@ du domaine
 *     (méthode reconnue pour délivrer les certificats HTTPS). Confirmation par un bouton (POST), jamais par la
 *     simple ouverture du lien : les antivirus de messagerie ouvrent les liens tout seuls.
 *  3. Enregistrement DNS TXT (existant, src/app/(app)/reseau/actions.ts).
 * À venir avec un domaine d'envoi Sentinelle : « envoyez-nous un mail » (signature DKIM et alignement DMARC).
 */

export const RESERVED_MAILBOXES = ["admin", "postmaster", "webmaster", "hostmaster"] as const;
export type ReservedMailbox = (typeof RESERVED_MAILBOXES)[number];
const PROOF_TTL_MS = 48 * 3600_000;
const appUrl = () => env.APP_URL.replace(/\/$/, "");
/** Table domain_proofs (migration 0038) : pas encore dans les types générés. */
const proofsDb = () => createAdminClient() as unknown as SupabaseClient;

const LEGAL_FORMS = new Set(["sas", "sasu", "sarl", "sa", "eurl", "sci", "snc", "scop", "scp", "selarl", "selas", "sel", "earl", "gaec", "sca", "scs", "societe", "ste", "ets", "etablissements"]);

/** Nom comparable : sans accents, casse, ponctuation ni forme juridique. */
export function comparableName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " et ")
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .filter((w) => w && !LEGAL_FORMS.has(w))
    .join(" ")
    .trim();
}

type RdapEntity = { roles?: string[]; vcardArray?: [string, [string, unknown, string, unknown][]]; remarks?: { type?: string; description?: string[] }[] };
type RdapDomain = { entities?: RdapEntity[]; events?: { eventAction: string; eventDate: string }[] };

export type HolderCheck =
  | { ok: true; holder: string }
  | { ok: false; reason: "not_fr" | "unavailable" | "not_organization" | "mismatch" | "disabled"; holder?: string };

/** Titulaire officiel d'un .fr (AFNIC) comparé au nom de l'entreprise. */
export async function registryHolderCheck(domain: string, companyName: string): Promise<HolderCheck> {
  const d = normalizeChannel("domain", domain);
  if (!d.endsWith(".fr")) return { ok: false, reason: "not_fr" };
  if (!env.ENABLE_RDAP) return { ok: false, reason: "disabled" };
  const data = await getJson<RdapDomain>(`https://rdap.nic.fr/domain/${encodeURIComponent(d)}`, 4000);
  if (!data?.entities) return { ok: false, reason: "unavailable" };
  const reg = data.entities.find((e) => e.roles?.includes("registrant"));
  if (!reg) return { ok: false, reason: "unavailable" };
  const type = reg.remarks?.find((r) => r.type === "contact type")?.description?.[0];
  const card = reg.vcardArray?.[1] ?? [];
  const holder = String(card.find((f) => f[0] === "org")?.[3] ?? card.find((f) => f[0] === "fn")?.[3] ?? "").trim();
  if (type !== "ORGANIZATION" || !holder) return { ok: false, reason: "not_organization" };
  const a = comparableName(holder);
  const b = comparableName(companyName);
  if (!a || !b || a !== b) return { ok: false, reason: "mismatch", holder };
  return { ok: true, holder };
}

/** Certifie le domaine d'une entreprise (création du canal au besoin), après les garde-fous habituels. */
async function certify(orgId: string, domain: string, proof: "registry_holder" | "admin_mailbox", actorUserId: string | null, detail: Record<string, unknown>): Promise<{ ok: true } | { ok: false; error: string }> {
  const d = normalizeChannel("domain", domain);
  const refusal = await domainCertificationRefusal(orgId, d);
  if (refusal) {
    await audit({ organizationId: orgId, actorUserId, action: "network.domain_refused", metadata: { domain: d, reason: refusal.code, proof } });
    return { ok: false, error: refusal.error };
  }
  const db = createAdminClient();
  const now = new Date().toISOString();
  const hash = channelHash("domain", d);
  const { data: existing } = await db.from("org_channels").select("id").eq("organization_id", orgId).eq("kind", "domain").eq("value_hash", hash).maybeSingle();
  if (existing) await db.from("org_channels").update({ status: "verified", proof, verified_at: now }).eq("id", existing.id);
  else await db.from("org_channels").insert({ organization_id: orgId, kind: "domain", value: d, value_hash: hash, status: "verified", proof, verified_at: now });
  const { data: org } = await db.from("organizations").select("email_domains").eq("id", orgId).single();
  await db.from("organizations").update({ email_domains: [...new Set([...(org?.email_domains ?? []), d])] }).eq("id", orgId);
  await recomputeLevel(orgId);
  await audit({ organizationId: orgId, actorUserId, action: "network.domain_verified", metadata: { domain: d, proof, ...detail } });
  return { ok: true };
}

/**
 * Étape 1, automatique : à l'activation, le domaine de l'adresse attestée par le partenaire est certifié
 * si son titulaire officiel est l'entreprise. Ne fait rien (et ne dit rien) sinon.
 */
export async function autoCertifyFromRegistry(orgId: string, attestedEmail: string, actorUserId: string | null): Promise<{ domain: string; certified: boolean; holder?: string }> {
  const domain = (attestedEmail.split("@")[1] ?? "").toLowerCase();
  if (!domain || FREE_EMAIL_PROVIDERS.has(domain)) return { domain, certified: false };
  const db = createAdminClient();
  const { data: org } = await db.from("organizations").select("name, kind").eq("id", orgId).single();
  if (!org || org.kind !== "company") return { domain, certified: false };
  const { data: already } = await db.from("org_channels").select("id").eq("organization_id", orgId).eq("kind", "domain").eq("status", "verified").limit(1);
  if (already?.length) return { domain, certified: true };
  const check = await registryHolderCheck(domain, org.name);
  if (!check.ok) return { domain, certified: false, holder: check.holder };
  const r = await certify(orgId, domain, "registry_holder", actorUserId, { holder: check.holder });
  return { domain, certified: r.ok, holder: check.holder };
}

/**
 * Vérification automatique demandée depuis la certification. Garde-fou contre les homonymes : seulement pour le domaine
 * de l'adresse d'un membre actif de l'espace (adresse prouvée à la connexion), jamais pour un domaine quelconque.
 */
export async function certifyByRegistry(orgId: string, domain: string, userId: string): Promise<{ ok: true; holder: string } | { ok: false; error: string }> {
  const d = normalizeChannel("domain", domain);
  if (!d.endsWith(".fr")) return { ok: false, error: "La vérification automatique ne marche que pour les domaines en .fr. Utilisez le lien sur admin@ ou l'enregistrement DNS." };
  const db = createAdminClient();
  const [{ data: org }, { data: members }] = await Promise.all([
    db.from("organizations").select("name").eq("id", orgId).single(),
    db.from("organization_members").select("email").eq("organization_id", orgId).eq("is_active", true),
  ]);
  const memberDomains = new Set((members ?? []).map((m) => (m.email ?? "").split("@")[1]?.toLowerCase()).filter(Boolean));
  if (!memberDomains.has(d)) return { ok: false, error: `Aucun membre de l'espace n'a d'adresse en @${d}. Utilisez le lien sur admin@ ou l'enregistrement DNS.` };
  const check = await registryHolderCheck(d, org?.name ?? "");
  if (!check.ok) {
    const why = {
      not_fr: "Ce n'est pas un domaine en .fr.",
      disabled: "La vérification automatique est indisponible pour le moment.",
      unavailable: "L'annuaire officiel des domaines n'a pas répondu. Réessayez dans quelques minutes.",
      not_organization: "L'annuaire officiel ne publie pas de titulaire « entreprise » pour ce domaine (titulaire particulier ou masqué).",
      mismatch: `D'après l'annuaire officiel, le titulaire du domaine est « ${check.holder ?? "?"} », pas ${org?.name ?? "votre entreprise"}.`,
    }[check.reason];
    return { ok: false, error: `${why} Utilisez plutôt le lien sur admin@ ou l'enregistrement DNS.` };
  }
  const r = await certify(orgId, d, "registry_holder", userId, { holder: check.holder, via: "certification" });
  return r.ok ? { ok: true, holder: check.holder } : r;
}

/** Étape 2 : envoie le lien de confirmation à une boîte réservée du domaine. */
export async function requestMailboxProof(input: { orgId: string; userId: string; domain: string; mailbox: ReservedMailbox }): Promise<{ ok: true; to: string } | { ok: false; error: string }> {
  const d = normalizeChannel("domain", input.domain);
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(d)) return { ok: false, error: "Nom de domaine invalide (ex. mon-entreprise.fr)." };
  if (FREE_EMAIL_PROVIDERS.has(d)) return { ok: false, error: "Ce domaine est celui d'une messagerie grand public : il ne peut pas être certifié pour votre entreprise." };
  if (!RESERVED_MAILBOXES.includes(input.mailbox)) return { ok: false, error: "Adresse non autorisée." };
  const db = createAdminClient();
  const { data: org } = await db.from("organizations").select("name").eq("id", input.orgId).single();
  const hash = channelHash("domain", d);
  let { data: ch } = await db.from("org_channels").select("id, status").eq("organization_id", input.orgId).eq("kind", "domain").eq("value_hash", hash).maybeSingle();
  if (ch?.status === "verified") return { ok: false, error: "Ce domaine est déjà certifié." };
  if (!ch) {
    const { data: created, error } = await db
      .from("org_channels")
      .insert({ organization_id: input.orgId, kind: "domain", value: d, value_hash: hash, challenge: `sentinelle-verification=${newCode()}${newCode()}` })
      .select("id, status")
      .single();
    if (error || !created) return { ok: false, error: "Ce domaine ne peut pas être ajouté pour l'instant." };
    ch = created;
  }
  // Au plus 3 envois par domaine et par 24 h
  const { count } = await proofsDb().from("domain_proofs").select("id", { count: "exact", head: true }).eq("channel_id", ch.id).gt("created_at", new Date(Date.now() - 86_400_000).toISOString());
  if ((count ?? 0) >= 3) return { ok: false, error: "Trois liens ont déjà été envoyés aujourd'hui pour ce domaine. Réessayez demain, ou utilisez une autre méthode." };

  const to = `${input.mailbox}@${d}`;
  const { token, hash: tokenHash } = newToken();
  await proofsDb().from("domain_proofs").insert({ organization_id: input.orgId, channel_id: ch.id, mailbox: to, token_hash: tokenHash, requested_by: input.userId, expires_at: new Date(Date.now() + PROOF_TTL_MS).toISOString() });
  const sent = await sendMail({
    to,
    subject: `Confirmez que ${d} appartient à ${org?.name ?? "votre entreprise"}`,
    text:
      `Bonjour,\n\n${org?.name ?? "Une entreprise"} demande à Sentinelle de certifier le domaine ${d} comme le sien. ` +
      `Ce mail arrive sur ${to} parce que seule la personne qui gère ce domaine peut lire cette adresse.\n\n` +
      `Si vous êtes d'accord, ouvrez ce lien et cliquez sur « Confirmer » (valable 48 heures) :\n${appUrl()}/domaine/confirmer/${token}\n\n` +
      `Si vous ne connaissez pas cette demande, ignorez ce mail : rien ne sera certifié.\n\nL'équipe Sentinelle`,
  });
  if (!sent) return { ok: false, error: `Le mail n'a pas pu partir vers ${to}. Vérifiez que cette adresse existe, ou essayez-en une autre.` };
  await audit({ organizationId: input.orgId, actorUserId: input.userId, action: "network.domain_mailbox_sent", metadata: { domain: d, mailbox: input.mailbox } });
  return { ok: true, to };
}

export type MailboxProof = { id: string; orgId: string; orgName: string; domain: string; mailbox: string } | "expired" | null;

export async function mailboxProof(token: string): Promise<MailboxProof> {
  if (!/^[A-Za-z0-9_-]{16,128}$/.test(token)) return null;
  const db = createAdminClient();
  const { data: p } = await proofsDb().from("domain_proofs").select("id, organization_id, channel_id, mailbox, expires_at, used_at").eq("token_hash", hashToken(token)).maybeSingle();
  if (!p || p.used_at) return null;
  if (new Date(p.expires_at).getTime() < Date.now()) return "expired";
  const [{ data: org }, { data: ch }] = await Promise.all([
    db.from("organizations").select("name").eq("id", p.organization_id).single(),
    db.from("org_channels").select("value").eq("id", p.channel_id).single(),
  ]);
  if (!ch) return null;
  return { id: p.id, orgId: p.organization_id, orgName: org?.name ?? "L'entreprise", domain: ch.value, mailbox: p.mailbox };
}

/** Confirmation (bouton de la page /domaine/confirmer/<jeton>) : usage unique. */
export async function confirmMailboxProof(token: string): Promise<{ ok: true; domain: string; orgName: string } | { ok: false; error: string }> {
  const p = await mailboxProof(token);
  if (p === "expired") return { ok: false, error: "Ce lien a expiré. Demandez-en un nouveau depuis l'espace de l'entreprise." };
  if (!p) return { ok: false, error: "Ce lien n'est plus valable." };
  const { data: claimed } = await proofsDb().from("domain_proofs").update({ used_at: new Date().toISOString() }).eq("id", p.id).is("used_at", null).select("id");
  if (!claimed?.length) return { ok: false, error: "Ce lien a déjà été utilisé." };
  const r = await certify(p.orgId, p.domain, "admin_mailbox", null, { mailbox: p.mailbox });
  if (!r.ok) return r;
  return { ok: true, domain: p.domain, orgName: p.orgName };
}
