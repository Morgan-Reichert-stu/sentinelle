import "server-only";
import { createHash } from "node:crypto";
import { createClient } from "@/lib/supabase/server";

/**
 * DOSSIER DE PREUVES d'une alerte, à remettre à la banque, à la police (plainte) ou à l'assureur.
 * Tout ce que Sentinelle a observé, dans l'ordre : le message ou le paiement, l'analyse et ses
 * signaux, les demandes de confirmation au partenaire, la résolution.
 * - Lu avec la session de l'utilisateur (RLS) : une entreprise n'exporte que ses propres données.
 * - Une empreinte SHA-256 du contenu est calculée : elle permet de prouver que le fichier
 *   n'a pas été modifié après l'export (l'export est tracé dans le journal d'audit).
 * - L'IBAN est donné en entier : c'est précisément ce que la banque et les enquêteurs demandent.
 */
export type EvidenceRow = { at: string | null; section: string; item: string; value: string };
export type Evidence = {
  meta: {
    alertId: string;
    title: string;
    level: string;
    status: string;
    amountAtStake: number | null;
    company: string;
    siren: string | null;
    generatedAt: string;
    generatedBy: string;
    organizationId: string;
  };
  rows: EvidenceRow[];
  sha256: string;
};

const LEVEL: Record<string, string> = { low: "Faible", medium: "Moyen", high: "Élevé", critical: "Critique" };
const STATUS: Record<string, string> = { open: "À traiter", fraud: "Fraude confirmée", legit: "Légitime", dismissed: "Écartée" };
export const CATEGORY: Record<string, string> = { fake_rib: "Faux changement de RIB", ceo_fraud: "Fraude au président", phishing: "Hameçonnage", lookalike: "Domaine sosie", partner_request: "Demande d'un partenaire" };
const OUTCOME: Record<string, string> = { pass: "Rassurant", info: "Information", warn: "À surveiller", fail: "Suspect" };

export async function alertEvidence(alertId: string, generatedBy: string): Promise<Evidence | null> {
  const db = await createClient();
  const { data: a } = await db.from("alerts").select("*").eq("id", alertId).maybeSingle();
  if (!a) return null;
  const { data: org } = await db.from("organizations").select("name, siren").eq("id", a.organization_id).single();
  const rows: EvidenceRow[] = [];
  const add = (at: string | null, section: string, item: string, value: unknown) => {
    if (value === null || value === undefined || value === "") return;
    rows.push({ at, section, item, value: typeof value === "string" ? value : JSON.stringify(value) });
  };

  add(a.created_at, "Alerte", "Titre", a.title);
  add(a.created_at, "Alerte", "Gravité", LEVEL[a.level] ?? a.level);
  add(a.created_at, "Alerte", "Catégorie", a.category ? CATEGORY[a.category] ?? a.category : null);
  add(a.created_at, "Alerte", "Montant en jeu (€)", a.amount_at_stake != null ? String(a.amount_at_stake) : null);

  // Ce qui a été observé
  if (a.entity_type === "email" && a.entity_id) {
    const { data: e } = await db.from("emails").select("*").eq("id", a.entity_id).maybeSingle();
    if (e) {
      add(e.received_at, "Message reçu", "Expéditeur affiché", e.from_name);
      add(e.received_at, "Message reçu", "Adresse de l'expéditeur", e.from_address);
      add(e.received_at, "Message reçu", "Adresse de réponse", e.reply_to);
      add(e.received_at, "Message reçu", "Destinataires", (e.to_addresses ?? []).join(", "));
      add(e.received_at, "Message reçu", "Objet", e.subject);
      add(e.received_at, "Message reçu", "Date de réception", e.received_at);
      const h = (e.headers ?? {}) as Record<string, unknown>;
      for (const k of ["spf", "dkim", "dmarc"]) add(e.received_at, "Message reçu", `Authentification ${k.toUpperCase()}`, h[k] as string);
      add(e.received_at, "Message reçu", "Texte du message", e.body_text);
    }
  }
  if (a.entity_type === "payment" && a.entity_id) {
    const { data: p } = await db.from("payments").select("amount, iban, label, status, created_at, sent_at, counterparties(name)").eq("id", a.entity_id).maybeSingle();
    if (p) {
      const cp = p.counterparties as unknown as { name: string } | null;
      add(p.created_at, "Virement", "Bénéficiaire déclaré", cp?.name);
      add(p.created_at, "Virement", "IBAN du bénéficiaire", p.iban);
      add(p.created_at, "Virement", "Montant (€)", String(p.amount));
      add(p.created_at, "Virement", "Libellé", p.label);
      add(p.created_at, "Virement", "Statut", p.status);
      add(p.sent_at, "Virement", "Envoyé le", p.sent_at);
    }
  }
  if (a.entity_type === "invoice" && a.entity_id) {
    const { data: f } = await db.from("invoices").select("external_number, issue_date, due_date, total_ttc, payment_iban, platform, counterparties(name)").eq("id", a.entity_id).maybeSingle();
    if (f) {
      const cp = f.counterparties as unknown as { name: string } | null;
      add(f.issue_date, "Facture reçue", "Fournisseur déclaré", cp?.name);
      add(f.issue_date, "Facture reçue", "Numéro", f.external_number);
      add(f.issue_date, "Facture reçue", "Montant TTC (€)", String(f.total_ttc));
      add(f.issue_date, "Facture reçue", "IBAN de paiement indiqué", f.payment_iban);
      add(f.issue_date, "Facture reçue", "Plateforme", f.platform);
    }
  }
  if (a.entity_type === "bank_account" && a.entity_id) {
    const { data: b } = await db.from("bank_accounts").select("iban, bank_name, holder_name, source, created_at, counterparties(name)").eq("id", a.entity_id).maybeSingle();
    if (b) {
      const cp = b.counterparties as unknown as { name: string } | null;
      add(b.created_at, "Coordonnées bancaires", "Tiers", cp?.name);
      add(b.created_at, "Coordonnées bancaires", "IBAN", b.iban);
      add(b.created_at, "Coordonnées bancaires", "Titulaire indiqué", b.holder_name);
      add(b.created_at, "Coordonnées bancaires", "Banque indiquée", b.bank_name);
      add(b.created_at, "Coordonnées bancaires", "Origine", b.source);
    }
  }

  // L'analyse de Sentinelle
  const { data: inv } = await db.from("investigations").select("risk_score, summary, recommendation, started_at, completed_at, ai_model").eq("id", a.investigation_id).maybeSingle();
  if (inv) {
    add(inv.completed_at ?? inv.started_at, "Analyse Sentinelle", "Score de risque (sur 100)", inv.risk_score != null ? String(inv.risk_score) : null);
    add(inv.completed_at ?? inv.started_at, "Analyse Sentinelle", "Résumé", inv.summary);
    add(inv.completed_at ?? inv.started_at, "Analyse Sentinelle", "Recommandation", inv.recommendation);
  }
  const { data: steps } = await db.from("investigation_steps").select("label, outcome, created_at").eq("investigation_id", a.investigation_id).order("id");
  for (const s of steps ?? []) add(s.created_at, "Signaux relevés", OUTCOME[s.outcome] ?? s.outcome, s.label);

  // Confirmation auprès du partenaire
  const { data: reqs } = await db.from("verification_requests").select("question, status, created_at, responded_at, response_note").eq("alert_id", alertId).order("created_at");
  for (const r of reqs ?? []) {
    add(r.created_at, "Confirmation du partenaire", "Question posée", r.question);
    add(r.responded_at ?? r.created_at, "Confirmation du partenaire", "Réponse", { pending: "En attente", confirmed: "« C'est bien nous »", denied: "« Ce n'est pas nous »", expired: "Expirée" }[r.status as string] ?? r.status);
    add(r.responded_at, "Confirmation du partenaire", "Note du partenaire", r.response_note);
  }

  // Résolution
  if (a.status !== "open") {
    add(a.resolved_at, "Résolution", "Décision", STATUS[a.status] ?? a.status);
    add(a.resolved_at, "Résolution", "Commentaire", a.resolution_note);
  }

  rows.sort((x, y) => (x.at ?? "").localeCompare(y.at ?? ""));
  const meta = {
    alertId: a.id,
    title: a.title,
    level: LEVEL[a.level] ?? a.level,
    status: STATUS[a.status] ?? a.status,
    amountAtStake: a.amount_at_stake != null ? Number(a.amount_at_stake) : null,
    company: org?.name ?? "",
    siren: org?.siren ?? null,
    generatedAt: new Date().toISOString(),
    generatedBy,
    organizationId: a.organization_id,
  };
  const sha256 = createHash("sha256").update(JSON.stringify({ meta: { ...meta, generatedAt: undefined }, rows })).digest("hex");
  return { meta, rows, sha256 };
}

/** CSV lisible par Excel en français : séparateur « ; », BOM UTF-8, guillemets échappés. */
export function toCsv(header: string[], lines: (string | number | null | undefined)[][]): string {
  const cell = (v: string | number | null | undefined) => {
    const s = v == null ? "" : String(v);
    return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return "﻿" + [header, ...lines].map((l) => l.map(cell).join(";")).join("\r\n") + "\r\n";
}

export function evidenceCsv(ev: Evidence): string {
  const head = [
    ["Dossier de preuves Sentinelle", ""],
    ["Entreprise", `${ev.meta.company}${ev.meta.siren ? ` (SIREN ${ev.meta.siren})` : ""}`],
    ["Alerte", ev.meta.title],
    ["Gravité / statut", `${ev.meta.level} · ${ev.meta.status}`],
    ["Généré le", ev.meta.generatedAt],
    ["Généré par", ev.meta.generatedBy],
    ["Empreinte SHA-256", ev.sha256],
    ["", ""],
  ];
  const body = toCsv(["Horodatage", "Rubrique", "Élément", "Valeur"], ev.rows.map((r) => [r.at ?? "", r.section, r.item, r.value]));
  return "﻿" + head.map((l) => l.map((c) => (/[";\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(";")).join("\r\n") + "\r\n" + body.replace(/^﻿/, "");
}
