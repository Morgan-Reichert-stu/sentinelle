/**
 * ROUTAGE DES ALERTES — qui prévenir, et pourquoi.
 *
 *  1. La catégorie est déduite des règles qui ont pesé (faux RIB, fraude au président…).
 *  2. Destinataires = ceux choisis dans Réglages > Équipe pour cette catégorie ;
 *     sinon « l'équipe concernée » : la personne visée (destinataire du mail, auteur
 *     du virement) + les dirigeants et administrateurs.
 *  3. Un destinataire absent (congés, déplacement) est remplacé par son responsable :
 *     une alerte ne doit jamais attendre dans la boîte d'une personne en vacances.
 *
 * Aucune dépendance au framework : utilisé par l'analyse (serveur) et par le script pnpm alerts:route.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

export type AlertCategory = "fake_rib" | "ceo_fraud" | "phishing" | "lookalike" | "partner_request";

const CATEGORY_LABEL: Record<AlertCategory, string> = {
  fake_rib: "les faux changements de RIB",
  ceo_fraud: "la fraude au président",
  phishing: "l'hameçonnage",
  lookalike: "les domaines sosies",
  partner_request: "les demandes des partenaires",
};

/** Catégorie d'une alerte d'après les codes des règles déclenchées (la plus grave l'emporte). */
export function categoryFromRules(codes: string[]): AlertCategory | null {
  const has = (...prefixes: string[]) => codes.some((c) => prefixes.some((p) => c === p || c.startsWith(p)));
  if (has("iban.", "message.bank_change_request", "network.uncertified_iban")) return "fake_rib";
  if (has("calendar.claimed_sender_absent", "identity.member_impersonation", "message.authority_claim")) return "ceo_fraud";
  if (has("message.credential_request")) return "phishing";
  if (has("domain.lookalike")) return "lookalike";
  return null;
}

type Member = { id: string; full_name: string; role: string; manager_id: string | null; is_active: boolean };
export type Recipient = { memberId: string; reason: string; replacesMemberId: string | null };

// Client Supabase (admin) passé en paramètre (serveur ou script).
type Db = SupabaseClient<Database>;

export async function resolveRecipients(
  db: Db,
  organizationId: string,
  category: AlertCategory | null,
  concernedMemberIds: string[],
  at: Date = new Date(),
): Promise<Recipient[]> {
  const iso = at.toISOString();
  const [{ data: members }, { data: routes }, { data: away }] = await Promise.all([
    db.from("organization_members").select("id, full_name, role, manager_id, is_active").eq("organization_id", organizationId),
    category ? db.from("alert_routes").select("member_id").eq("organization_id", organizationId).eq("category", category) : Promise.resolve({ data: [] }),
    db.from("calendar_events").select("member_id, kind, title").eq("organization_id", organizationId).in("kind", ["absence", "travel"]).lte("starts_at", iso).gte("ends_at", iso),
  ]);
  const M = (members ?? []) as Member[];
  const byId = new Map(M.map((m) => [m.id, m]));
  const absentWhy = new Map<string, string>(((away ?? []) as { member_id: string; kind: string }[]).map((a) => [a.member_id, a.kind === "travel" ? "en déplacement" : "absent(e)"]));

  // 1. Destinataires voulus
  const chosen = ((routes ?? []) as { member_id: string | null }[]).map((r) => r.member_id).filter((id): id is string => !!id);
  const wanted: Recipient[] = chosen.length
    ? chosen.map((id) => ({ memberId: id, reason: `Destinataire choisi pour ${category ? CATEGORY_LABEL[category] : "ces alertes"}`, replacesMemberId: null }))
    : [
        ...concernedMemberIds.map((id) => ({ memberId: id, reason: "Personne concernée par la situation", replacesMemberId: null })),
        ...M.filter((m) => m.is_active && (m.role === "owner" || m.role === "admin")).map((m) => ({ memberId: m.id, reason: m.role === "owner" ? "Dirigeant(e)" : "Administrateur", replacesMemberId: null })),
      ];

  // 2. Remplacer les absents par leur responsable (en remontant si besoin)
  const out = new Map<string, Recipient>();
  const unreachable: Recipient[] = [];
  for (const r of wanted) {
    const m = byId.get(r.memberId);
    if (!m || !m.is_active) continue;
    let target: Member | undefined = m;
    for (let i = 0; target && absentWhy.has(target.id) && i < 5; i++) target = target.manager_id ? byId.get(target.manager_id) : undefined;
    if (!target || !target.is_active) {
      unreachable.push({ ...r, reason: `${r.reason} (${absentWhy.get(m.id)}, sans remplaçant)` });
      continue;
    }
    const replaced = target.id !== m.id;
    if (!out.has(target.id) || replaced === false) {
      out.set(target.id, replaced ? { memberId: target.id, reason: `Remplace ${m.full_name} (${absentWhy.get(m.id)})`, replacesMemberId: m.id } : r);
    }
  }
  // Jamais d'alerte sans destinataire : à défaut, on prévient quand même les absents
  if (!out.size) for (const r of unreachable) out.set(r.memberId, r);
  return [...out.values()];
}

/** Enregistre la catégorie et les destinataires d'une alerte. */
export async function routeAlert(db: Db, organizationId: string, alertId: string, ruleCodes: string[], concernedMemberIds: string[], at?: Date) {
  const category = categoryFromRules(ruleCodes);
  const recipients = await resolveRecipients(db, organizationId, category, concernedMemberIds, at);
  await db.from("alerts").update({ category }).eq("id", alertId).eq("organization_id", organizationId);
  if (recipients.length) {
    await db.from("alert_recipients").upsert(
      recipients.map((r) => ({ organization_id: organizationId, alert_id: alertId, member_id: r.memberId, reason: r.reason, replaces_member_id: r.replacesMemberId })),
      { onConflict: "alert_id,member_id" },
    );
  }
  return { category, recipients };
}
