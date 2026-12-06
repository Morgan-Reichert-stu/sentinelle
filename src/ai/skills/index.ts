import "server-only";
import { maskIbans } from "@/ai/pool/plan";
import type { AgentCode } from "@/ai/prompts";
import { audit } from "@/core/audit/log";
import { searchClientContext } from "@/core/context/search";
import { sendText, toE164, twilioConfigured } from "@/core/notify/out-of-band";
import { createLimiter } from "@/core/pool/rate-limit";
import { resilienceParts } from "@/core/resilience";
import { quickCheck } from "@/core/verify/quick-check";
import { callMemberAboutAlert } from "@/core/voice/calls";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * COMPÉTENCES DES AGENTS — les outils que Claude peut appeler.
 *  - Lecture : vérifier, consulter. Action : prévenir ou appeler un MEMBRE de l'entreprise.
 *  - Aucune compétence ne touche l'argent, un IBAN, une fiche tiers ou le statut d'une alerte.
 *  - Chaque appel est borné à l'entreprise du contexte ; les identifiants donnés par le modèle sont revérifiés.
 *  - Droits : table `agent_tool_grants` (un agent sans droit n'a pas l'outil) ; actions limitées en nombre.
 */
export type SkillContext = {
  organizationId: string;
  agent: AgentCode;
  /** La personne qui parle à l'assistant ; null quand un agent agit seul (chef d'orchestre). */
  actor: { memberId: string; fullName: string } | null;
  /** Alerte en cours de traitement (chef d'orchestre). */
  alertId?: string;
  /** Actions (messages, appels) encore permises dans cette conversation. */
  actsLeft: number;
};

export type Skill = {
  name: string;
  kind: "read" | "act";
  description: string;
  input_schema: { type: "object"; properties: Record<string, unknown>; required: string[]; additionalProperties: false };
  run: (ctx: SkillContext, input: Record<string, unknown>) => Promise<unknown>;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const str = (v: unknown, max = 300) => (typeof v === "string" ? v.slice(0, max) : "");
const orgActs = createLimiter(20, 60 * 60_000);

/** Messages envoyés hors de l'application : textes FIXES, sans donnée sensible ni lien. */
export const NOTIFY_REASONS = {
  identity_impersonated: "Sentinelle : quelqu'un se fait passer pour vous auprès de votre entreprise. Ne validez aucune demande faite en votre nom et ouvrez l'application Sentinelle.",
  payment_needs_review: "Sentinelle : un paiement à risque attend une vérification avant d'être validé. Ouvrez l'application Sentinelle, rubrique À traiter.",
  alert_waiting: "Sentinelle : une alerte demande votre attention. Ouvrez l'application Sentinelle, rubrique À traiter.",
  colleague_message: "",
} as const;
export type NotifyReason = keyof typeof NOTIFY_REASONS;

/** Note libre d'un collègue : ni lien, ni IBAN, ni retour à la ligne, 240 caractères. */
export function sanitizeNote(raw: string) {
  return maskIbans(raw)
    .replace(/https?:\/\/\S+|www\.\S+/gi, "[lien retiré]")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 240);
}

async function member(ctx: SkillContext, id: unknown) {
  if (typeof id !== "string" || !UUID.test(id)) return null;
  const { data } = await createAdminClient().from("organization_members").select("id, full_name, phone, role").eq("id", id).eq("organization_id", ctx.organizationId).eq("is_active", true).maybeSingle();
  return data;
}

function spendAct(ctx: SkillContext) {
  if (ctx.actsLeft <= 0) return "Limite d'actions atteinte pour cette conversation.";
  if (orgActs(ctx.organizationId)) return "Trop de messages envoyés cette heure-ci : réessayez plus tard.";
  ctx.actsLeft -= 1;
  return null;
}

const obj = (properties: Record<string, unknown>, required: string[]) => ({ type: "object" as const, properties, required, additionalProperties: false as const });

export const SKILLS: Skill[] = [
  {
    name: "check_identifier",
    kind: "read",
    description: "Vérifie un IBAN, une adresse mail, un numéro de téléphone ou un nom de domaine auprès de Sentinelle (partenaires connus, réseau certifié, base de menaces, âge du domaine). À appeler dès qu'un identifiant est cité. Le verdict « caution » veut dire NON VÉRIFIÉ, pas fiable.",
    input_schema: obj({ value: { type: "string", description: "L'identifiant tel que donné par la personne" } }, ["value"]),
    async run(ctx, input) {
      const r = await quickCheck(ctx.organizationId, str(input.value, 120));
      if ("error" in r) return { error: r.error };
      return { kind: r.kind, verdict: r.verdict, title: r.title, reasons: r.reasons.slice(0, 5).map((x) => x.text), known_partner: r.counterparty?.name ?? null, call_back: r.callback ? { name: r.callback.name, phone: r.callback.phone } : null };
    },
  },
  {
    name: "list_open_alerts",
    kind: "read",
    description: "Liste les alertes ouvertes de l'entreprise (les plus récentes d'abord) et le nombre de propositions des agents en attente de décision.",
    input_schema: obj({}, []),
    async run(ctx) {
      const db = createAdminClient();
      const [{ data: open }, { count }] = await Promise.all([
        db.from("alerts").select("id, level, title, created_at").eq("organization_id", ctx.organizationId).eq("status", "open").order("created_at", { ascending: false }).limit(50),
        db.from("agent_proposals").select("id", { count: "exact", head: true }).eq("organization_id", ctx.organizationId).eq("status", "proposed"),
      ]);
      const alerts = open ?? [];
      return { total: alerts.length, high_or_critical: alerts.filter((a) => a.level === "high" || a.level === "critical").length, proposals_waiting: count ?? 0, latest: alerts.slice(0, 8).map((a) => ({ id: a.id, level: a.level, title: a.title, created_at: a.created_at })) };
    },
  },
  {
    name: "get_alert",
    kind: "read",
    description: "Détail d'une alerte : résumé, conseil, et les constats des vérifications. L'identifiant vient de list_open_alerts.",
    input_schema: obj({ alert_id: { type: "string" } }, ["alert_id"]),
    async run(ctx, input) {
      const id = str(input.alert_id, 40);
      if (!UUID.test(id)) return { error: "Identifiant d'alerte invalide." };
      const db = createAdminClient();
      const { data: a } = await db.from("alerts").select("id, level, title, status, created_at, investigation_id, investigations(summary, recommendation, risk_score)").eq("id", id).eq("organization_id", ctx.organizationId).maybeSingle();
      if (!a) return { error: "Alerte introuvable." };
      const { data: steps } = await db.from("investigation_steps").select("label, outcome").eq("investigation_id", a.investigation_id).in("outcome", ["warn", "fail"]).limit(8);
      return { level: a.level, title: a.title, status: a.status, score: a.investigations?.risk_score, summary: a.investigations?.summary, recommendation: a.investigations?.recommendation, findings: (steps ?? []).map((s) => maskIbans(s.label)) };
    },
  },
  {
    name: "get_protection_score",
    kind: "read",
    description: "Score de résilience de l'entreprise sur 100 et son détail (certification, fournisseurs reliés, alertes traitées, formation, domaines).",
    input_schema: obj({}, []),
    async run(ctx) {
      const r = await resilienceParts(createAdminClient() as never, ctx.organizationId);
      return { score: r.score, parts: r.parts };
    },
  },
  {
    name: "search_company_context",
    kind: "read",
    description: "Cherche dans ce que Sentinelle sait de l'entreprise : fournisseurs habituels, équipe et valideurs, absences, habitudes de paiement, obligations légales. Fiches tirées des données de l'entreprise et des registres officiels, jamais du contenu des mails.",
    input_schema: obj({ query: { type: "string", description: "Quelques mots-clés en français" } }, ["query"]),
    async run(ctx, input) {
      const hits = await searchClientContext(ctx.organizationId, str(input.query, 200), 3);
      return hits.map((h) => ({ title: h.title, body: h.body.slice(0, 700), source: h.source }));
    },
  },
  {
    name: "list_team",
    kind: "read",
    description: "Membres actifs de l'entreprise : identifiant, nom, rôle, s'ils sont joignables par téléphone et s'ils sont absents aujourd'hui. Ne renvoie aucun numéro.",
    input_schema: obj({}, []),
    async run(ctx) {
      const db = createAdminClient();
      const now = new Date().toISOString();
      const [{ data: ms }, { data: away }] = await Promise.all([
        db.from("organization_members").select("id, full_name, role, phone, manager_id").eq("organization_id", ctx.organizationId).eq("is_active", true).order("full_name"),
        db.from("calendar_events").select("member_id").eq("organization_id", ctx.organizationId).in("kind", ["absence", "travel"]).lte("starts_at", now).gte("ends_at", now),
      ]);
      const absent = new Set((away ?? []).map((a) => a.member_id));
      return (ms ?? []).map((m) => ({ member_id: m.id, name: m.full_name, role: m.role, reachable_by_phone: !!toE164(m.phone), away_today: absent.has(m.id), manager_id: m.manager_id }));
    },
  },
  {
    name: "notify_member",
    kind: "act",
    description: "Prévient un membre de l'entreprise : notification dans Sentinelle, plus SMS ou WhatsApp si son numéro est enregistré. Le texte envoyé hors de l'application est fixé par le motif ; « colleague_message » transmet une courte note de la personne qui te parle (sans lien ni IBAN). member_id vient de list_team.",
    input_schema: obj({ member_id: { type: "string" }, reason: { type: "string", enum: Object.keys(NOTIFY_REASONS) }, note: { type: "string", description: "Seulement avec colleague_message : la note à transmettre, 240 caractères au plus" } }, ["member_id", "reason", "note"]),
    async run(ctx, input) {
      const m = await member(ctx, input.member_id);
      if (!m) return { done: false, reason: "Membre introuvable dans cette entreprise." };
      const reason = str(input.reason, 40) as NotifyReason;
      if (!(reason in NOTIFY_REASONS)) return { done: false, reason: "Motif inconnu." };
      let text: string = NOTIFY_REASONS[reason];
      if (reason === "colleague_message") {
        const note = sanitizeNote(str(input.note, 600));
        if (!ctx.actor || !note) return { done: false, reason: "Une note transmise demande une personne connectée et un texte." };
        text = `Sentinelle, message de ${ctx.actor.fullName} : ${note}`;
      }
      const refused = spendAct(ctx);
      if (refused) return { done: false, reason: refused };
      const db = createAdminClient();
      await db.from("org_notifications").insert({ organization_id: ctx.organizationId, kind: "info", title: `Message pour ${m.full_name}`, body: text, link: ctx.alertId ? `/a-traiter?item=alert:${ctx.alertId}` : "/a-traiter" });
      const to = toE164(m.phone);
      const sent = to && twilioConfigured() ? await sendText(to, `${text} Ce message ne contient aucun lien.`).catch(() => false) : false;
      await audit({ organizationId: ctx.organizationId, actorKind: "system", action: "agent.notify_member", entityType: "organization_member", entityId: m.id, metadata: { agent: ctx.agent, reason, by: ctx.actor?.memberId ?? null, phone: sent } });
      return { done: true, member: m.full_name, in_app: true, by_phone_message: sent, note: sent ? undefined : "Notification dans l'application seulement (pas de numéro ou envoi de messages non configuré)." };
    },
  },
  {
    name: "call_member",
    kind: "act",
    description: "Fait appeler un membre par Sentinelle à propos d'une alerte OUVERTE : un court message vocal sans donnée sensible, la personne confirme en appuyant sur 1. À réserver aux risques critiques ou à une demande explicite.",
    input_schema: obj({ member_id: { type: "string" }, alert_id: { type: "string" } }, ["member_id", "alert_id"]),
    async run(ctx, input) {
      const m = await member(ctx, input.member_id);
      if (!m) return { done: false, reason: "Membre introuvable dans cette entreprise." };
      const alertId = str(input.alert_id, 40);
      if (!UUID.test(alertId)) return { done: false, reason: "Identifiant d'alerte invalide." };
      const refused = spendAct(ctx);
      if (refused) return { done: false, reason: refused };
      const r = await callMemberAboutAlert(ctx.organizationId, alertId, m.id);
      await audit({ organizationId: ctx.organizationId, actorKind: "system", action: "agent.call_member", entityType: "alert", entityId: alertId, metadata: { agent: ctx.agent, member: m.id, by: ctx.actor?.memberId ?? null, placed: r.placed } });
      return r.placed ? { done: true, member: m.full_name } : { done: false, reason: r.reason };
    },
  },
];

/** Droits de l'agent (table agent_tool_grants), gardés 60 s en mémoire. Erreur de lecture = aucun outil. */
const grantCache = new Map<string, { at: number; set: Set<string> }>();
export async function grantedSkills(agent: AgentCode, opts: { readOnly?: boolean } = {}): Promise<Skill[]> {
  let g = grantCache.get(agent);
  if (!g || Date.now() - g.at > 60_000) {
    const { data, error } = await createAdminClient().from("agent_tool_grants").select("tool_code").eq("agent_code", agent);
    g = { at: Date.now(), set: new Set(error ? [] : (data ?? []).map((d) => d.tool_code)) };
    grantCache.set(agent, g);
  }
  // search_company_context est accordé en base sous le nom search_client_context
  const has = (n: string) => g!.set.has(n) || (n === "search_company_context" && g!.set.has("search_client_context"));
  return SKILLS.filter((s) => has(s.name) && (!opts.readOnly || s.kind === "read"));
}
