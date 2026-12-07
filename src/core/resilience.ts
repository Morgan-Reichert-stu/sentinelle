import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import type { Session } from "@/core/auth/session";
import { createClient } from "@/lib/supabase/server";
import { MODULES } from "@/core/training/modules";

/**
 * SCORE DE RÉSILIENCE (0-100) — repère simple de la protection de l'entreprise,
 * et les prochaines actions qui le font progresser le plus.
 *   Certification de la page      25
 *   Fournisseurs certifiés        25
 *   Alertes traitées              20
 *   Équipe formée                 15
 *   Domaines sosies traités       15
 */
export type NextAction = { label: string; href: string; effort: string; gain: number };

// Client Supabase (utilisateur ou système) : la même formule sert à l'entreprise et à ses partenaires.
type Db = SupabaseClient<Database>;

/**
 * Calcul du score pour une entreprise donnée (utilisé aussi par l'espace partenaire, en lecture système).
 * Requêtes bornées : des comptages (`head: true`) plutôt que le chargement de toutes les lignes,
 * pour rester rapide avec des milliers de tiers ou d'alertes.
 */
export async function resilienceParts(supabase: Db, org: string) {
  const count = { count: "exact" as const, head: true };
  const [{ data: me }, { count: supplierCount }, { count: linkedCount }, { count: totalAlerts }, { count: openCount }, { data: members }, { data: trainings }, { count: lookalikes }] = await Promise.all([
    supabase.from("organizations").select("certification_level").eq("id", org).single(),
    supabase.from("counterparties").select("id", count).eq("organization_id", org).eq("kind", "supplier"),
    // Fournisseurs reliés à une entreprise certifiée du réseau : un seul comptage (jointure), sans liste d'identifiants
    supabase
      .from("counterparties")
      .select("id, org_relationships!org_relationships_customer_counterparty_id_fkey!inner(id)", count)
      .eq("organization_id", org)
      .eq("kind", "supplier")
      .eq("org_relationships.customer_org_id", org)
      .eq("org_relationships.status", "active"),
    supabase.from("alerts").select("id", count).eq("organization_id", org),
    supabase.from("alerts").select("id", count).eq("organization_id", org).eq("status", "open"),
    supabase.from("organization_members").select("id").eq("organization_id", org).eq("is_active", true).neq("role", "viewer").limit(2000),
    supabase.from("training_completions").select("member_id, module_id").eq("organization_id", org).limit(20000),
    supabase.from("domain_watch").select("*", count).eq("organization_id", org).eq("status", "open"),
  ]);

  const level = me?.certification_level ?? 0;
  const suppliers = supplierCount ?? 0;
  const linkedSuppliers = Math.min(linkedCount ?? 0, suppliers);
  const coverage = suppliers ? linkedSuppliers / suppliers : 0;
  const openAlerts = openCount ?? 0;
  const alertScore = totalAlerts ? 1 - openAlerts / totalAlerts : 1;
  const trained = new Set((trainings ?? []).map((t) => t.member_id));
  const participation = members?.length ? members.filter((m) => trained.has(m.id)).length / members.length : 0;

  const parts = {
    certification: Math.round((25 * level) / 4),
    network: Math.round(25 * coverage),
    alerts: Math.round(20 * alertScore),
    training: Math.round(15 * participation),
    domains: lookalikes ? 5 : 15,
  };
  const score = Object.values(parts).reduce((a, b) => a + b, 0);
  return { score, parts, level, openAlerts, lookalikes: lookalikes ?? 0, suppliers, linkedSuppliers, trainings: trainings ?? [] };
}

export async function resilience(session: Session) {
  const supabase = await createClient();
  const { score, parts, level, openAlerts, lookalikes, suppliers, linkedSuppliers, trainings } = await resilienceParts(supabase, session.organization.id);
  const actions: NextAction[] = [];
  if (openAlerts) actions.push({ label: `Vérifier ${openAlerts} situation${openAlerts > 1 ? "s" : ""} à risque`, href: "/a-traiter", effort: "2 min", gain: 20 - parts.alerts });
  if (lookalikes) actions.push({ label: `Traiter ${lookalikes} domaine${lookalikes > 1 ? "s" : ""} qui imite${lookalikes > 1 ? "nt" : ""} le vôtre`, href: "/protection/domaines", effort: "1 clic", gain: 10 });
  if (level < 4) actions.push({ label: `Terminer la certification (${level}/4)`, href: "/reseau/certification", effort: "5 min", gain: 25 - parts.certification });
  const missing = suppliers - linkedSuppliers;
  if (missing) actions.push({ label: `Inviter ${missing} fournisseur${missing > 1 ? "s" : ""} non certifié${missing > 1 ? "s" : ""}`, href: "/partenaires?n=invite", effort: "1 clic", gain: 25 - parts.network });
  const myModules = new Set(trainings.filter((t) => t.member_id === session.member.id).map((t) => t.module_id));
  const nextModule = MODULES.find((m) => !myModules.has(m.id));
  if (nextModule) actions.push({ label: `Formation : ${nextModule.title.toLowerCase()}`, href: `/protection/formations/${nextModule.id}`, effort: `${nextModule.minutes} min`, gain: 15 - parts.training });

  actions.sort((a, b) => b.gain - a.gain);
  return { score, parts, openAlerts, actions: actions.slice(0, 3) };
}

/** La résilience en mots (le chiffre seul ne parle à personne). */
export function resilienceLabel(score: number): { label: string; cls: string } {
  if (score >= 80) return { label: "Excellente", cls: "text-emerald-800" };
  if (score >= 55) return { label: "Bonne", cls: "text-slate-900" };
  return { label: "À renforcer", cls: "text-amber-800" };
}
