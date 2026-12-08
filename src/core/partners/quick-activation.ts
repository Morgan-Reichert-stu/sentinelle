import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/**
 * ACTIVATION EN TROIS GESTES (TPE).
 * Le lien d'invitation, envoyé UNIQUEMENT à l'adresse attestée par le partenaire, à usage unique et limité dans le
 * temps, suffit à ouvrir la session d'un NOUVEAU compte : plus de code à recopier. Un compte qui existe déjà
 * (autre espace, double authentification, clé d'accès) garde la connexion habituelle : le lien ne contourne jamais
 * une protection déjà en place.
 */
const raw = () => createAdminClient() as unknown as SupabaseClient;

export type AccountState = { kind: "new" } | { kind: "fresh"; userId: string } | { kind: "protected"; userId: string };

/** « new » : aucun compte ; « fresh » : compte jamais utilisé ni protégé (invitation précédente non aboutie) ; « protected » : sinon. */
export async function accountStateFor(email: string): Promise<AccountState> {
  const db = raw();
  const { data: id } = await db.rpc("staff_user_id_by_email", { p_email: email });
  if (!id) return { kind: "new" };
  const { data } = await createAdminClient().auth.admin.getUserById(id as string);
  const u = data.user;
  if (!u) return { kind: "new" };
  const { count } = await db.from("organization_members").select("id", { count: "exact", head: true }).eq("user_id", u.id);
  const hasFactor = (u.factors ?? []).some((f) => f.status === "verified");
  if (hasFactor || (count ?? 0) > 0 || u.last_sign_in_at) return { kind: "protected", userId: u.id };
  return { kind: "fresh", userId: u.id };
}

/** Ouvre la session du compte (créé au besoin) dans les cookies de la réponse. */
export async function openSessionForInvitee(email: string): Promise<{ ok: true; userId: string; accessToken: string | null } | { ok: false }> {
  const admin = createAdminClient();
  const state = await accountStateFor(email);
  if (state.kind === "protected") return { ok: false };
  if (state.kind === "new") {
    const { error } = await admin.auth.admin.createUser({ email, email_confirm: true });
    if (error) return { ok: false };
  }
  const { data: link, error } = await admin.auth.admin.generateLink({ type: "magiclink", email });
  const tokenHash = link?.properties?.hashed_token;
  if (error || !tokenHash) return { ok: false };
  const supabase = await createClient();
  const { data, error: vErr } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: "magiclink" });
  if (vErr || !data.user) return { ok: false };
  return { ok: true, userId: data.user.id, accessToken: data.session?.access_token ?? null };
}

/** « marie.martin@… » → « Marie Martin » ; adresse générique (contact@, direction@…) → null. */
export function nameFromEmail(email: string): string | null {
  const local = (email.split("@")[0] ?? "").toLowerCase();
  if (/^(contact|info|direction|admin|compta|comptabilite|gestion|accueil|bonjour|hello|office|secretariat|ventes?|commercial)\d*$/.test(local)) return null;
  const parts = local.split(/[._-]+/).filter((p) => /^[a-zà-ÿ]{2,}$/.test(p));
  if (parts.length < 2) return null;
  return parts.slice(0, 3).map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(" ");
}

type Seed = { name: string; auxNum?: string }[];

const LEGAL = new Set(["sas", "sasu", "sarl", "sa", "eurl", "sci", "snc", "scop", "scp", "selarl", "selas", "sel", "ste", "societe", "ets"]);
const key = (n: string) =>
  n.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").split(" ").filter((w) => w && !LEGAL.has(w)).join(" ");
const pretty = (n: string) => {
  const s = n.replace(/\s+/g, " ").trim().slice(0, 200);
  return s === s.toUpperCase() ? s.toLowerCase().replace(/(^|\s)\p{L}/gu, (m) => m.toUpperCase()) : s;
};

/**
 * Fournisseurs transmis par le partenaire (lus dans le FEC du client) : créés dans l'espace du client à son activation,
 * sans doublon, puis la liste est effacée de l'invitation. Renvoie le nombre de fournisseurs surveillés.
 */
export async function importSupplierSeed(portfolioId: string, orgId: string): Promise<number> {
  const db = raw();
  const { data: row } = await db.from("partner_portfolios").select("supplier_seed").eq("id", portfolioId).maybeSingle();
  const seed = (row?.supplier_seed ?? []) as Seed;
  if (!Array.isArray(seed) || seed.length === 0) return 0;

  const { data: existing } = await db.from("counterparties").select("name").eq("organization_id", orgId);
  const seen = new Set((existing ?? []).map((c: { name: string }) => key(c.name)));
  const fresh: { name: string; auxNum?: string }[] = [];
  for (const s of seed.slice(0, 2000)) {
    const k = key(s.name);
    if (!k || seen.has(k)) continue;
    seen.add(k);
    fresh.push({ name: pretty(s.name), auxNum: s.auxNum });
  }
  let created = 0;
  for (let i = 0; i < fresh.length; i += 500) {
    const part = fresh.slice(i, i + 500);
    const { data } = await db.from("counterparties").insert(part.map((s) => ({ organization_id: orgId, name: s.name, kind: "supplier", country: "FR" }))).select("id, name");
    const ids = (data ?? []) as { id: string; name: string }[];
    created += ids.length;
    const auxByKey = new Map(part.filter((s) => s.auxNum).map((s) => [key(s.name), s.auxNum!]));
    const refs = ids
      .map((c) => ({ c, aux: auxByKey.get(key(c.name)) }))
      .filter((r) => r.aux)
      .map((r) => ({ organization_id: orgId, provider: "fec", entity_type: "counterparty", entity_id: r.c.id, external_id: r.aux }));
    if (refs.length) await db.from("external_refs").insert(refs);
  }
  await db.from("partner_portfolios").update({ supplier_seed: null }).eq("id", portfolioId);
  const { count } = await db.from("counterparties").select("id", { count: "exact", head: true }).eq("organization_id", orgId).eq("kind", "supplier");
  return count ?? created;
}
