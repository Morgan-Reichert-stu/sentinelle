import "server-only";
import { maskIbans, type AgentCode } from "@/ai/prompts";
import { findPages } from "@/core/assistant/pages";
import { GUIDE_SITUATIONS, normalizeForSearch, searchText } from "@/core/guide/situations";
import { resilienceParts, resilienceLabel } from "@/core/resilience";
import { quickCheck } from "@/core/verify/quick-check";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * COMPÉTENCES DE L'ASSISTANT (reprises de la branche « agents », en LECTURE SEULE) :
 * vérifier, consulter, retrouver une page, expliquer une arnaque.
 *  - Aucune compétence ne touche l'argent, un IBAN, une fiche tiers, une alerte ou un réglage.
 *  - Aucune n'envoie de message ni ne passe d'appel (téléphonie et WhatsApp non intégrés).
 *  - Chaque appel est borné à l'entreprise du contexte ; les identifiants donnés par le modèle sont revérifiés.
 */
export type SkillContext = {
  organizationId: string;
  agent: AgentCode;
  actor: { memberId: string; fullName: string } | null;
};

export type Skill = {
  name: string;
  description: string;
  input_schema: { type: "object"; properties: Record<string, unknown>; required: string[]; additionalProperties: false };
  run: (ctx: SkillContext, input: Record<string, unknown>) => Promise<unknown>;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const str = (v: unknown, max = 300) => (typeof v === "string" ? v.slice(0, max) : "");
const obj = (properties: Record<string, unknown>, required: string[]) => ({ type: "object" as const, properties, required, additionalProperties: false as const });

export const SKILLS: Skill[] = [
  {
    name: "check_identifier",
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
    description: "Liste les alertes ouvertes de l'entreprise, les plus récentes d'abord.",
    input_schema: obj({}, []),
    async run(ctx) {
      const { data } = await createAdminClient().from("alerts").select("id, level, title, created_at").eq("organization_id", ctx.organizationId).eq("status", "open").order("created_at", { ascending: false }).limit(30);
      const alerts = data ?? [];
      return { total: alerts.length, high_or_critical: alerts.filter((a) => a.level === "high" || a.level === "critical").length, latest: alerts.slice(0, 6).map((a) => ({ id: a.id, level: a.level, title: a.title, created_at: a.created_at, page: `/a-traiter?item=alert:${a.id}` })) };
    },
  },
  {
    name: "get_alert",
    description: "Détail d'une alerte : résumé, conseil, constats des vérifications et page à ouvrir. L'identifiant vient de list_open_alerts.",
    input_schema: obj({ alert_id: { type: "string" } }, ["alert_id"]),
    async run(ctx, input) {
      const id = str(input.alert_id, 40);
      if (!UUID.test(id)) return { error: "Identifiant d'alerte invalide." };
      const db = createAdminClient();
      const { data: a } = await db.from("alerts").select("id, level, title, status, investigation_id, investigations(summary, recommendation)").eq("id", id).eq("organization_id", ctx.organizationId).maybeSingle();
      if (!a) return { error: "Alerte introuvable." };
      const { data: steps } = await db.from("investigation_steps").select("label, outcome").eq("investigation_id", a.investigation_id).in("outcome", ["warn", "fail"]).limit(8);
      return { level: a.level, title: a.title, status: a.status, summary: a.investigations?.summary, recommendation: a.investigations?.recommendation, findings: (steps ?? []).map((s) => maskIbans(s.label)), page: `/a-traiter?item=alert:${a.id}` };
    },
  },
  {
    name: "get_protection",
    description: "Niveau de protection de l'entreprise (en mots) et ce qui le ferait progresser.",
    input_schema: obj({}, []),
    async run(ctx) {
      const r = await resilienceParts(createAdminClient(), ctx.organizationId);
      return { level: resilienceLabel(r.score).label, certification_level: r.level, open_alerts: r.openAlerts, lookalike_domains: r.lookalikes, parts: r.parts };
    },
  },
  {
    name: "find_page",
    description: "Retrouve la page de l'application où faire quelque chose (vérifier, inviter un fournisseur, certifier, régler l'équipe…). Renvoie des adresses internes à proposer à la personne.",
    input_schema: obj({ need: { type: "string", description: "Ce que la personne veut faire, en quelques mots" } }, ["need"]),
    async run(_ctx, input) {
      return { pages: findPages(str(input.need, 200)).map((p) => ({ href: p.href, label: p.label, what: p.what })) };
    },
  },
  {
    name: "get_guide",
    description: "Explique une situation de fraude (faux RIB, fraude au président, hameçonnage, fausse facture, faux conseiller, domaine sosie, changement de SIM, j'ai cliqué, entreprise usurpée, déjà payé) : signes, marche à suivre, page du guide.",
    input_schema: obj({ topic: { type: "string", description: "La situation décrite par la personne" } }, ["topic"]),
    async run(_ctx, input) {
      const q = normalizeForSearch(str(input.topic, 200));
      const words = q.split(/\s+/).filter((w) => w.length > 3);
      const best = GUIDE_SITUATIONS.map((s) => ({ s, n: words.filter((w) => searchText(s).includes(w)).length })).sort((a, b) => b.n - a.n)[0];
      if (!best || !best.n) return { error: "Aucune fiche ne correspond.", all: GUIDE_SITUATIONS.map((s) => s.shortTitle) };
      const s = best.s;
      return { title: s.title, in_short: s.oneLiner, signs: s.signs.map((x) => x.text), what_to_do: s.steps.map((x) => x.text), page: `/guide/${s.slug}` };
    },
  },
];
