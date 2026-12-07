import "server-only";
import { cache } from "react";
import type { Session } from "@/core/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { must } from "@/lib/supabase/query";

/**
 * BOÎTE « À TRAITER » — une seule liste pour tout ce qui demande une action :
 *  - alert         : situation à risque détectée par Sentinelle
 *  - request       : un client nous demande de confirmer une demande à notre nom
 *  - impersonation : quelqu'un s'est fait passer pour nous
 *  - network_broadcast : alerte réseau (« alerte de quartier ») : une fraude circule au nom d'un de nos partenaires
 *  - task          : étape de mise en route (certification…)
 * Les éléments « en attente » (une confirmation demandée à un partenaire) sont
 * listés à part : ils ne demandent pas d'action de notre part.
 */
export type InboxKind = "alert" | "request" | "impersonation" | "lookalike" | "certified_change" | "partner" | "network_broadcast" | "task";

export type InboxItem = {
  key: string;
  kind: InboxKind;
  id: string;
  title: string;
  subtitle: string;
  level?: string; // pour les alertes
  createdAt: string;
  urgent: boolean;
  /** L'élément est adressé au membre connecté (destinataires des alertes, Réglages > Équipe) */
  forMe: boolean;
};

const LEVEL_ORDER: Record<string, number> = { critical: 0, high: 1, medium: 2, low: 3 };

export const getInbox = cache(async (session: Session) => {
  const supabase = await createClient();
  const org = session.organization.id;
  // Alertes réseau (lancée en parallèle des autres requêtes)
  const broadcastsP = supabase.from("network_broadcasts").select("id, category, title, body, created_at, holds_fraud_iban").eq("organization_id", org).eq("status", "open");

  const [alerts, requests, notifs, me, waiting, lookalikes, receipts, recipients, routes, partnerAsks] = await Promise.all([
    supabase.from("alerts").select("id, level, title, created_at, investigations(summary)").eq("organization_id", org).eq("status", "open"),
    supabase.from("verification_requests").select("id, requester_org_id, question, created_at").eq("target_org_id", org).eq("status", "pending"),
    supabase.from("org_notifications").select("id, title, body, created_at").eq("organization_id", org).eq("kind", "impersonation").eq("is_read", false),
    supabase.from("organizations").select("certification_level").eq("id", org).single(),
    supabase.from("verification_requests").select("id, target_org_id, alert_id, created_at, contacts(full_name)").eq("requester_org_id", org).eq("status", "pending"),
    supabase.from("domain_watch").select("id, lookalike_domain, watched_domain, technique, first_seen").eq("organization_id", org).eq("status", "open"),
    supabase.from("certified_change_receipts").select("id, created_at, certified_changes(organization_id, new_bank)").eq("customer_org_id", org).eq("status", "pending"),
    supabase.from("alert_recipients").select("alert_id, member_id").eq("organization_id", org),
    supabase.from("alert_routes").select("category, member_id").eq("organization_id", org),
    supabase.from("partner_portfolios").select("id, partner_org_id, created_at, attest_identity").eq("client_org_id", org).eq("status", "pending"),
  ]);
  // Une panne de base ne doit jamais ressembler à une boîte vide (« rien à traiter ») :
  // on lève une erreur, affichée par la page d'erreur de la console.
  must(alerts, "À traiter : alertes");
  must(requests, "À traiter : demandes");
  must(me, "À traiter : entreprise");

  // À qui s'adresse chaque élément ?
  const myId = session.member.id;
  const isAdmin = session.member.role === "owner" || session.member.role === "admin";
  const recipientsOf = new Map<string, string[]>();
  for (const r of recipients.data ?? []) recipientsOf.set(r.alert_id, [...(recipientsOf.get(r.alert_id) ?? []), r.member_id]);
  // Alerte sans destinataire enregistré (anciennes alertes) : toute l'équipe
  const alertForMe = (id: string) => !recipientsOf.has(id) || recipientsOf.get(id)!.includes(myId);
  const routedToMe = (category: string, fallback: boolean) => {
    const chosen = (routes.data ?? []).filter((r) => r.category === category && r.member_id).map((r) => r.member_id);
    return chosen.length ? chosen.includes(myId) : fallback;
  };

  const changeOrg = (r: { certified_changes: { organization_id: string } | null }) => r.certified_changes?.organization_id ?? "";
  const orgIds = [...new Set([...(partnerAsks.data ?? []).map((r) => r.partner_org_id), ...(requests.data ?? []).map((r) => r.requester_org_id), ...(waiting.data ?? []).map((r) => r.target_org_id), ...(receipts.data ?? []).map(changeOrg)].filter((id): id is string => Boolean(id)))];
  const { data: orgs } = orgIds.length
    ? await createAdminClient().from("organizations").select("id, name").in("id", orgIds)
    : { data: [] as { id: string; name: string }[] };
  const nameOf = (id: string) => (orgs ?? []).find((o) => o.id === id)?.name ?? "Une entreprise";

  const items: InboxItem[] = [
    ...(alerts.data ?? []).map((a) => ({
      key: `alert:${a.id}`,
      kind: "alert" as const,
      id: a.id,
      title: a.title,
      subtitle: a.investigations?.summary ?? "",
      level: a.level,
      createdAt: a.created_at,
      urgent: a.level === "critical" || a.level === "high",
      forMe: alertForMe(a.id),
    })),
    ...(requests.data ?? []).map((r) => ({
      key: `request:${r.id}`,
      kind: "request" as const,
      id: r.id,
      title: `${nameOf(r.requester_org_id)} vous demande une confirmation`,
      subtitle: r.question,
      createdAt: r.created_at,
      urgent: true,
      forMe: routedToMe("partner_request", ["owner", "admin", "manager", "accountant"].includes(session.member.role)),
    })),
    ...(notifs.data ?? []).map((n) => ({
      key: `impersonation:${n.id}`,
      kind: "impersonation" as const,
      id: n.id,
      title: n.title,
      subtitle: n.body ?? "",
      createdAt: n.created_at,
      urgent: true,
      forMe: isAdmin,
    })),
    ...(lookalikes.data ?? []).map((l) => ({
      key: `lookalike:${l.id}`,
      kind: "lookalike" as const,
      id: l.id,
      title: `« ${l.lookalike_domain} » imite votre domaine`,
      subtitle: `${l.technique} à partir de ${l.watched_domain}. Prévenez vos partenaires avant qu'il ne serve.`,
      createdAt: l.first_seen,
      urgent: true,
      forMe: routedToMe("lookalike", isAdmin),
    })),
    ...(receipts.data ?? []).map((r) => ({
      key: `certified_change:${r.id}`,
      kind: "certified_change" as const,
      id: r.id,
      title: `${nameOf(changeOrg(r))} a changé de RIB (changement certifié)`,
      subtitle: "Nouvel IBAN prouvé par la banque. Mettez à jour votre fiche fournisseur.",
      createdAt: r.created_at,
      urgent: false,
      forMe: routedToMe("fake_rib", ["owner", "admin", "accountant"].includes(session.member.role)),
    })),
  ];
  const { data: broadcasts } = await broadcastsP;
  for (const b of broadcasts ?? []) {
    items.push({
      key: `network_broadcast:${b.id}`,
      kind: "network_broadcast",
      id: b.id,
      title: b.title,
      subtitle: b.body.split("\n").find((l) => /^(Attention|Vérifiez|Ne répondez)/.test(l)) ?? b.body,
      createdAt: b.created_at,
      urgent: true,
      forMe: b.category === "fake_rib" ? routedToMe("fake_rib", ["owner", "admin", "accountant"].includes(session.member.role)) : routedToMe(b.category, isAdmin),
    });
  }
  for (const p of partnerAsks.data ?? []) {
    items.push({
      key: `partner:${p.id}`,
      kind: "partner",
      id: p.id,
      title: `${nameOf(p.partner_org_id)} souhaite suivre votre protection`,
      subtitle: p.attest_identity ? "Avec une attestation de vos données : votre certification avancera d'un coup." : "Il verra votre niveau de protection, jamais vos mails ni vos coordonnées bancaires.",
      createdAt: p.created_at,
      urgent: false,
      forMe: isAdmin,
    });
  }
  const level = me.data?.certification_level ?? 0;
  if (level < 4 && session.member.role !== "viewer") {
    items.push({
      key: "task:certification",
      kind: "task",
      id: "certification",
      title: level === 0 ? "Certifiez la page de votre entreprise" : `Terminez la certification (niveau ${level}/4)`,
      subtitle: "Vos partenaires pourront vérifier automatiquement vos mails et votre IBAN.",
      createdAt: new Date(0).toISOString(),
      urgent: false,
      forMe: isAdmin,
    });
  }

  items.sort((a, b) => {
    if (a.urgent !== b.urgent) return a.urgent ? -1 : 1;
    const la = LEVEL_ORDER[a.level ?? ""] ?? 9;
    const lb = LEVEL_ORDER[b.level ?? ""] ?? 9;
    if (la !== lb) return la - lb;
    return b.createdAt.localeCompare(a.createdAt);
  });

  const pending = (waiting.data ?? []).map((w) => ({ id: w.id, alertId: w.alert_id, partner: w.target_org_id ? nameOf(w.target_org_id) : (w.contacts?.full_name ?? "Votre contact de confiance"), createdAt: w.created_at }));
  return { items, pending, count: items.filter((i) => i.kind !== "task").length, mine: items.filter((i) => i.forMe && i.kind !== "task").length };
});
