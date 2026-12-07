import "server-only";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { categoryFromRules } from "@/core/team/alert-routing";

/**
 * LETTRE MENSUELLE « Le mois de la fraude ».
 *
 * - Chiffres réels, calculés en base sur tout le réseau Sentinelle (client admin),
 *   mais UNIQUEMENT des agrégats : jamais de nom d'entreprise, de mail, d'IBAN,
 *   de domaine ni d'identifiant. Rien de ce qui sort d'ici ne permet d'identifier quelqu'un.
 * - Abonnement ouvert à tous (y compris messageries grand public) : c'est de la sensibilisation.
 *
 * ENVOI : aucun mail n'est réellement envoyé (pas de SMTP dans ce projet).
 * En production, une tâche planifiée le 1er de chaque mois appellerait
 * `monthlyEdition(-1)` (mois écoulé) et enverrait le numéro à `activeSubscribers()`
 * via le fournisseur de mails transactionnels (SPF / DKIM / DMARC sur notre domaine),
 * avec le lien de désinscription `/newsletter/desabonnement?t=<jeton>` dans chaque mail
 * et l'en-tête List-Unsubscribe (désinscription en un clic).
 */

// ─── Abonnements ─────────────────────────────────────────────────────────────

const emailSchema = z.string().trim().toLowerCase().max(254).email();
const subscribeSchema = z.object({
  email: emailSchema,
  organizationId: z.string().uuid().optional(),
  source: z.enum(["console", "public"]),
});

export type SubscribeResult = { ok: true } | { ok: false; error: string };

/**
 * Inscrit une adresse. Idempotent : réinscrire ne crée pas de doublon.
 * Une adresse DÉSINSCRITE n'est jamais réactivée par un simple formulaire (n'importe qui peut taper
 * l'adresse d'un autre) : on laisse la désinscription en place et on répond le même message neutre,
 * pour ne pas révéler si l'adresse était déjà connue.
 */
export async function subscribe(email: string, opts: { organizationId?: string; source: "console" | "public" }): Promise<SubscribeResult> {
  const parsed = subscribeSchema.safeParse({ email, ...opts });
  if (!parsed.success) return { ok: false, error: "Adresse e-mail invalide." };
  const { email: address, organizationId, source } = parsed.data;
  const db = createAdminClient();

  const { data: existing, error: readError } = await db
    .from("newsletter_subscribers")
    .select("id, status, organization_id")
    .eq("email", address)
    .maybeSingle();
  if (readError) return { ok: false, error: "Inscription impossible pour le moment." };

  if (existing) {
    if (existing.status === "unsubscribed") return { ok: true };
    if (!existing.organization_id && organizationId) {
      await db.from("newsletter_subscribers").update({ organization_id: organizationId }).eq("id", existing.id);
    }
    return { ok: true };
  }

  const { error } = await db.from("newsletter_subscribers").insert({
    email: address,
    organization_id: organizationId ?? null,
    source,
    status: "active",
    unsubscribe_token: randomBytes(24).toString("base64url"),
  });
  // Course entre deux envois simultanés : l'adresse existe déjà, c'est un succès.
  if (error && error.code !== "23505") return { ok: false, error: "Inscription impossible pour le moment." };
  return { ok: true };
}

/** Désinscription en un clic par jeton. Ne révèle jamais l'adresse concernée. */
export async function unsubscribe(token: string): Promise<boolean> {
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(token)) return false;
  const db = createAdminClient();
  const { data } = await db
    .from("newsletter_subscribers")
    .update({ status: "unsubscribed" })
    .eq("unsubscribe_token", token)
    .select("id");
  return (data?.length ?? 0) > 0;
}

/** Abonnés actifs (pour l'envoi mensuel en production). */
export async function activeSubscribers() {
  const { data } = await createAdminClient()
    .from("newsletter_subscribers")
    .select("email, unsubscribe_token")
    .eq("status", "active");
  return data ?? [];
}

// ─── Numéro du mois ──────────────────────────────────────────────────────────

export type AttackType = "fake_rib" | "ceo_fraud" | "phishing" | "fake_invoice" | "lookalike";

export const ATTACK_LABELS: Record<AttackType, string> = {
  fake_rib: "Faux changement de RIB",
  ceo_fraud: "Fraude au président",
  phishing: "Hameçonnage",
  fake_invoice: "Fausse facture",
  lookalike: "Domaine sosie",
};

const ATTACK_ORDER: AttackType[] = ["fake_rib", "ceo_fraud", "phishing", "fake_invoice", "lookalike"];

const TIPS: Record<AttackType, { title: string; text: string }> = {
  fake_rib: {
    title: "Un nouveau RIB ? On rappelle avant de payer.",
    text: "Appelez le fournisseur au numéro que vous connaissez déjà (jamais celui du mail) avant tout premier virement vers un nouvel IBAN.",
  },
  ceo_fraud: {
    title: "Urgent + confidentiel = on ralentit.",
    text: "Une demande de virement « secrète » au nom du dirigeant se vérifie toujours par un autre canal, même s'il est en déplacement.",
  },
  phishing: {
    title: "Ne saisissez jamais un mot de passe depuis un lien reçu.",
    text: "Ouvrez vous-même le site depuis vos favoris. Un vrai service ne vous demande pas vos codes par mail.",
  },
  fake_invoice: {
    title: "Comparez la facture à vos habitudes.",
    text: "Fournisseur connu, montant habituel, même IBAN que d'habitude ? Au moindre écart, demandez confirmation au fournisseur.",
  },
  lookalike: {
    title: "Lisez l'adresse lettre par lettre.",
    text: "« fournisseur-exemple.fr » n'est pas « fournisseurs-exemple.fr ». Les fraudeurs achètent des domaines presque identiques à ceux de vos partenaires.",
  },
};

const GENERAL_TIPS = [
  { title: "Deux personnes pour les gros virements.", text: "Au-dessus d'un montant fixé à l'avance, un second collègue valide. Simple et très efficace." },
  { title: "Parlez-en en équipe.", text: "Une tentative évitée se partage : c'est ainsi que chacun apprend à reconnaître la suivante." },
];

export type MonthlyEdition = {
  monthLabel: string; // « décembre 2026 »
  periodStart: string;
  periodEnd: string;
  totalAlerts: number;
  previousTotalAlerts: number;
  attacks: { type: AttackType; label: string; count: number; previous: number; changePct: number | null }[];
  newConfirmedThreats: number;
  fraudAmount: number;
  fraudCount: number;
  tips: { title: string; text: string }[];
};

function monthBounds(offset: number) {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const end = new Date(now.getFullYear(), now.getMonth() + offset + 1, 1);
  return { start, end };
}

type AlertRow = { id: string; investigation_id: string; category: string | null; entity_type: string; title: string; status: string; amount_at_stake: number | null };

/** Type d'attaque d'une alerte : facture, sinon catégorie enregistrée, sinon règles déclenchées. */
function attackType(a: AlertRow, rulesByInvestigation: Map<string, string[]>): AttackType | null {
  if (a.entity_type === "invoice" || /^fausse facture/i.test(a.title)) return "fake_invoice";
  if (a.category && a.category !== "partner_request") return a.category as AttackType;
  const fromRules = categoryFromRules(rulesByInvestigation.get(a.investigation_id) ?? []);
  return fromRules && fromRules !== "partner_request" ? fromRules : null;
}

async function countAttacks(start: Date, end: Date) {
  const db = createAdminClient();
  const [{ data: alerts }, { count: lookalikes }] = await Promise.all([
    db
      .from("alerts")
      .select("id, investigation_id, category, entity_type, title, status, amount_at_stake")
      .gte("created_at", start.toISOString())
      .lt("created_at", end.toISOString())
      .limit(10_000),
    // Domaines sosies détectés par la surveillance (hors alertes mail).
    db.from("domain_watch").select("id", { count: "exact", head: true }).gte("first_seen", start.toISOString()).lt("first_seen", end.toISOString()),
  ]);
  const rows = (alerts ?? []) as AlertRow[];

  // Alertes anciennes sans catégorie : on relit les règles qui ont pesé.
  const uncategorised = rows.filter((a) => !a.category && a.entity_type !== "invoice").map((a) => a.investigation_id);
  const rulesByInvestigation = new Map<string, string[]>();
  if (uncategorised.length) {
    const { data: steps } = await db
      .from("investigation_steps")
      .select("investigation_id, detail")
      .in("investigation_id", uncategorised.slice(0, 500));
    for (const s of steps ?? []) {
      const rule = (s.detail as { rule?: unknown } | null)?.rule;
      if (typeof rule !== "string") continue;
      rulesByInvestigation.set(s.investigation_id, [...(rulesByInvestigation.get(s.investigation_id) ?? []), rule]);
    }
  }

  const counts = Object.fromEntries(ATTACK_ORDER.map((t) => [t, 0])) as Record<AttackType, number>;
  let fraudAmount = 0;
  let fraudCount = 0;
  for (const a of rows) {
    const t = attackType(a, rulesByInvestigation);
    if (t) counts[t]++;
    if (a.status === "fraud") {
      fraudCount++;
      fraudAmount += Number(a.amount_at_stake ?? 0);
    }
  }
  counts.lookalike += lookalikes ?? 0;
  return { counts, total: rows.length, fraudAmount, fraudCount };
}

/**
 * Numéro du mois civil (0 = mois en cours, -1 = mois précédent).
 * Agrégats seulement : aucune donnée identifiante n'est lue en clair ni renvoyée.
 */
export async function monthlyEdition(monthOffset = 0): Promise<MonthlyEdition> {
  const { start, end } = monthBounds(monthOffset);
  const prev = monthBounds(monthOffset - 1);
  const db = createAdminClient();

  const [current, previous, { count: threats }] = await Promise.all([
    countAttacks(start, end),
    countAttacks(prev.start, prev.end),
    db
      .from("reputation_entries")
      .select("id", { count: "exact", head: true })
      .eq("status", "blacklisted")
      .gte("first_seen", start.toISOString())
      .lt("first_seen", end.toISOString()),
  ]);

  const attacks = ATTACK_ORDER.map((type) => {
    const count = current.counts[type];
    const before = previous.counts[type];
    return {
      type,
      label: ATTACK_LABELS[type],
      count,
      previous: before,
      changePct: before > 0 ? Math.round(((count - before) / before) * 100) : null,
    };
  }).sort((a, b) => b.count - a.count || ATTACK_ORDER.indexOf(a.type) - ATTACK_ORDER.indexOf(b.type));

  // Conseils : d'abord ceux des attaques les plus fréquentes, puis des conseils généraux (3 à 5 au total).
  const seen = attacks.filter((a) => a.count > 0).slice(0, 4).map((a) => TIPS[a.type]);
  const base = seen.length ? seen : [TIPS.fake_rib, TIPS.ceo_fraud, TIPS.phishing];
  const tips = [...base, ...GENERAL_TIPS].slice(0, Math.max(3, Math.min(5, base.length + 1)));

  return {
    monthLabel: start.toLocaleDateString("fr-FR", { month: "long", year: "numeric" }),
    periodStart: start.toISOString(),
    periodEnd: end.toISOString(),
    totalAlerts: current.total,
    previousTotalAlerts: previous.total,
    attacks,
    newConfirmedThreats: threats ?? 0,
    fraudAmount: Math.round(current.fraudAmount),
    fraudCount: current.fraudCount,
    tips,
  };
}
