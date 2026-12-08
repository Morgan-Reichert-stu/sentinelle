import "server-only";
import { staffDb } from "@/core/staff/db";

/**
 * ROBOTS DE MODÉRATION. Chaque règle est UNE requête SQL bornée (fenêtre de temps ou petit ensemble récent),
 * exécutée en base par `public.moderation_bot(rule)` (migration 0031). Un robot ne crée jamais de doublon :
 * l'index unique partiel (rule, organization_id) where status = 'open' fait rafraîchir le détail du
 * signalement déjà ouvert au lieu d'en créer un autre.
 * Lancés par la tâche planifiée /api/cron/moderation et par le bouton « Lancer les robots maintenant ».
 */
export const BOT_RULES = [
  { rule: "threat_reports.abuse", label: "Signalements en rafale ou très contestés", detail: "Plus de 20 identifiants signalés en 24 h, ou plus de la moitié des signalements (90 j, au moins 4) contestés." },
  { rule: "org.new_aggressive", label: "Entreprise récente très active", detail: "Moins de 7 jours et déjà au moins 1 signalement de fraude ou 5 demandes de confirmation." },
  { rule: "org.impersonation", label: "Risque d'usurpation par le nom", detail: "Nom très proche (trigrammes ≥ 0,6) d'une entreprise certifiée, ou mots de banque / assurance sans agrément (créées depuis 90 j)." },
  { rule: "api.canary", label: "Clé d'API piégée utilisée", detail: "Au moins une utilisation d'une clé piège en 24 h (signalement global)." },
  { rule: "api.key_abuse", label: "Clés d'API d'une entreprise sous attaque", detail: "Au moins 10 événements de sécurité en 24 h liés au préfixe d'une de ses clés." },
  { rule: "threat.disputed_entries", label: "Entrées de la base de menaces très contestées", detail: "3 contestations en attente ou plus sur une même entrée (signalement global)." },
  { rule: "integration.failing", label: "Connecteurs en échec répété", detail: "Connecteur en erreur depuis plus d'une heure." },
  { rule: "partner.attest_burst", label: "Attestations en rafale", detail: "Un partenaire atteste 10 clients en 1 h ou 30 en 24 h." },
] as const;

export type BotRule = (typeof BOT_RULES)[number]["rule"];

export const RULE_LABELS: Record<string, string> = Object.fromEntries(BOT_RULES.map((r) => [r.rule, r.label]));

export function ruleLabel(rule: string): string {
  if (rule.startsWith("staff.manual")) return "Signalement manuel";
  if (rule.startsWith("user.community.")) return "Signalement de la communauté";
  if (rule.startsWith("user.")) return "Signalement d'un utilisateur";
  return RULE_LABELS[rule] ?? rule;
}

/** Lance toutes les règles ; renvoie le nombre de NOUVEAUX signalements par règle (-1 si la règle a échoué). */
export async function runModerationBots(): Promise<Record<BotRule, number>> {
  const db = staffDb();
  const out = {} as Record<BotRule, number>;
  for (const { rule } of BOT_RULES) {
    const { data, error } = await db.rpc("moderation_bot", { p_rule: rule });
    if (error) console.error("[moderation] règle en échec", rule, error.message);
    out[rule] = error ? -1 : Number(data ?? 0);
  }
  return out;
}
