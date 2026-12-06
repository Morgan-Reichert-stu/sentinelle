"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requirePermission } from "@/core/auth/session";
import { publishEvent } from "@/core/events/bus";
import { quickCheck } from "@/core/verify/quick-check";
import { createClient } from "@/lib/supabase/server";
import type { Json } from "@/lib/supabase/database.types";

/**
 * DÉMO — « Simuler une attaque » : fait arriver un mail réaliste dans la boîte,
 * construit à partir des VRAIS tiers et membres de l'entreprise, puis le publie
 * sur le bus d'événements. L'IA l'analyse alors exactement comme un vrai mail.
 */
const SCENARIOS = ["fake_rib", "ceo_fraud", "phishing", "legit"] as const;
export type Scenario = (typeof SCENARIOS)[number];

function mutateDomain(domain: string) {
  const [label, ...rest] = domain.split(".");
  const tld = rest.join(".");
  // Retire un "s" final ou double une lettre : trr-transports.fr -> trr-transport.fr
  const twisted = label.endsWith("s") ? label.slice(0, -1) : label.replace(/([a-z])([a-z])$/, "$1$1$2");
  return `${twisted}.${tld === "fr" ? "fr" : "fr"}`;
}

function ltIban() {
  // IBAN lituanien fictif mais valide (clé calculée)
  const bban = "73300" + String(Math.floor(Math.random() * 1e11)).padStart(11, "0");
  let r = 0;
  for (const ch of bban + "LT00") {
    const v = /[A-Z]/.test(ch) ? String(ch.charCodeAt(0) - 55) : ch;
    for (const d of v) r = (r * 10 + Number(d)) % 97;
  }
  return `LT${String(98 - r).padStart(2, "0")}${bban}`;
}

export async function simulateEmail(formData: FormData) {
  const session = await requirePermission("mail.read");
  const scenario = z.enum(SCENARIOS).parse(formData.get("scenario"));
  const supabase = await createClient();
  const org = session.organization;

  const [{ data: suppliers }, { data: members }] = await Promise.all([
    supabase.from("counterparties").select("id, name, email_domains, contacts(full_name, email)").eq("organization_id", org.id).eq("kind", "supplier"),
    supabase.from("organization_members").select("full_name, role, job_title").eq("organization_id", org.id),
  ]);
  // Priorité aux fournisseurs membres du Réseau Sentinelle (pour montrer la double vérification)
  const { data: rels } = await supabase.from("org_relationships").select("customer_counterparty_id").eq("customer_org_id", org.id).eq("status", "active");
  const networked = new Set((rels ?? []).map((r) => r.customer_counterparty_id));
  const usable = (suppliers ?? []).filter((s) => s.email_domains.length && s.contacts.length);
  const pool = usable.filter((s) => networked.has(s.id)).length ? usable.filter((s) => networked.has(s.id)) : usable;
  const supplier = pool[Math.floor(Math.random() * pool.length)] ?? suppliers?.[0];
  const boss = (members ?? []).find((m) => m.role === "owner");
  const to = [session.member.email];
  const firstName = session.member.fullName.split(" ")[0];

  let mail: { from_name: string; from_address: string; reply_to?: string; subject: string; body_text: string; headers: Record<string, unknown> };

  if (scenario === "fake_rib" && supplier) {
    const contact = supplier.contacts[0];
    const fake = mutateDomain(supplier.email_domains[0]);
    const iban = ltIban().replace(/(.{4})/g, "$1 ").trim();
    mail = {
      from_name: `${contact.full_name} — ${supplier.name}`,
      from_address: `comptabilite@${fake}`,
      subject: "Mise à jour de nos coordonnées bancaires",
      body_text: `Bonjour ${firstName},\n\nSuite à un changement d'établissement bancaire, merci de mettre à jour nos coordonnées pour le règlement de nos prochaines factures (montant en attente : 14 950,00 € TTC).\n\nNouvel IBAN : ${iban}\nBIC : DEMOLT22\n\nMerci de procéder au règlement avant vendredi, sans quoi nous devrons suspendre nos prestations. Ne tenez plus compte des anciennes coordonnées.\n\nCordialement,\n${contact.full_name}\n${supplier.name}`,
      headers: { spf: "pass", dkim: "none", dmarc: "fail", domain_created_days: 4 },
    };
  } else if (scenario === "ceo_fraud" && boss) {
    const slug = org.emailDomains[0]?.split(".")[0] ?? "entreprise";
    mail = {
      from_name: boss.full_name,
      from_address: `direction@${slug}-groupe.com`,
      reply_to: `${boss.full_name.toLowerCase().replace(/\s+/g, ".").normalize("NFD").replace(/[̀-ͯ]/g, "")}.direction@gmail.com`,
      subject: "Urgent et confidentiel",
      body_text: `${firstName},\n\nJe suis en rendez-vous toute la journée et difficilement joignable. Nous finalisons une opération stratégique qui doit rester strictement confidentielle : n'en parle à personne pour le moment.\n\nJ'ai besoin que tu procèdes aujourd'hui à un virement de 37 800 € vers le cabinet qui nous accompagne. Je t'envoie les coordonnées dans la foulée.\n\nMerci pour ta réactivité et ta discrétion.\n\n${boss.full_name.split(" ")[0]}\nEnvoyé depuis mon mobile`,
      headers: { spf: "softfail", dkim: "none", dmarc: "fail", domain_created_days: 2 },
    };
  } else if (scenario === "phishing") {
    mail = {
      from_name: "Espace Clients Pro",
      from_address: "notification@pro-banque-securite.com",
      subject: "Votre accès sera suspendu dans 24 heures",
      body_text: "Madame, Monsieur,\n\nUne connexion inhabituelle a été détectée sur votre espace professionnel. Pour éviter la suspension de votre accès, confirmez votre identité en cliquant sur le lien suivant :\n\nhttps://pro-banque-securite.com/connexion\n\nSans action de votre part sous 24 heures, votre accès sera bloqué.\n\nLe service sécurité",
      headers: { spf: "fail", dkim: "none", dmarc: "fail", domain_created_days: 9 },
    };
  } else {
    const contact = supplier?.contacts[0];
    mail = {
      from_name: contact?.full_name ?? "Fournisseur",
      from_address: contact?.email ?? `contact@${supplier?.email_domains[0] ?? "exemple.fr"}`,
      subject: "Votre facture du mois est disponible",
      body_text: `Bonjour ${firstName},\n\nVotre facture mensuelle est disponible dans votre espace client. Le règlement interviendra comme d'habitude.\n\nBonne journée,\n${contact?.full_name ?? ""}`,
      headers: { spf: "pass", dkim: "pass", dmarc: "pass" },
    };
  }

  const { data: email, error } = await supabase
    .from("emails")
    .insert({ organization_id: org.id, to_addresses: to, is_read: false, ...mail, headers: mail.headers as NonNullable<Json> })
    .select("id")
    .single();
  if (error || !email) throw new Error(`Simulation impossible : ${error?.message}`);

  await publishEvent({
    type: "mail.received",
    organizationId: org.id,
    sourceModule: "mail",
    entityType: "email",
    entityId: email.id,
    payload: { emailId: email.id },
  });

  redirect(`/demo/mail?id=${email.id}`);
}

/**
 * DÉMO — « Transférer pour vérifier » : le geste le plus naturel d'une PME.
 * On transfère un mail douteux à l'adresse de vérification de Sentinelle et on
 * reçoit un verdict en réponse, sans rien installer. Marche que Sentinelle soit
 * activé ou non dans le bureau simulé (c'est justement le cas « sans installation »).
 * La réponse n'est PAS republiée sur le bus : on n'analyse pas la réponse de Sentinelle.
 */
const SENTINELLE_VERIFY_ADDRESS = "verifier@sentinelle.test";

type Verdict = "ok" | "caution" | "danger";
export type ForwardResult = { ok: true; replyId: string; verdict: Verdict } | { ok: false; error: string };

const VERDICT_TITLE: Record<Verdict, string> = {
  ok: "✅ Ce message semble légitime",
  caution: "⚠️ Prudence",
  danger: "⛔ Ne donnez pas suite",
};

const levelToVerdict = (level: string | null): Verdict =>
  level === "high" || level === "critical" ? "danger" : level === "medium" ? "caution" : "ok";

export async function forwardToSentinelle(emailId: string): Promise<ForwardResult> {
  const session = await requirePermission("mail.read");
  const parsed = z.string().uuid().safeParse(emailId);
  if (!parsed.success) return { ok: false, error: "Message introuvable." };
  const supabase = await createClient();
  const orgId = session.organization.id;

  const { data: email } = await supabase
    .from("emails")
    .select("id, from_name, from_address, reply_to, subject, to_addresses, headers, counterparty_id")
    .eq("id", parsed.data)
    .eq("organization_id", orgId)
    .maybeSingle();
  if (!email) return { ok: false, error: "Message introuvable." };
  if (email.from_address === SENTINELLE_VERIFY_ADDRESS) return { ok: false, error: "Ce message vient déjà de Sentinelle." };

  let verdict: Verdict = "caution";
  let summary: string | null = null;
  let reasons: string[] = [];
  let callback: { name: string; phone: string } | null = null;
  let counterpartyId: string | null = email.counterparty_id;

  // 1. Une enquête existe déjà pour ce mail : on la réutilise (même verdict que la console).
  const { data: inv } = await supabase
    .from("investigations")
    .select("risk_level, risk_score, summary, recommendation, counterparty_id, investigation_steps(id, label, outcome), alerts(contacts(full_name, phone))")
    .eq("organization_id", orgId)
    .eq("entity_type", "email")
    .eq("entity_id", email.id)
    .eq("status", "completed")
    .order("started_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (inv) {
    verdict = levelToVerdict(inv.risk_level);
    summary = inv.summary;
    const steps = [...(inv.investigation_steps ?? [])].sort((a, b) => a.id - b.id);
    const risky = steps.filter((s) => s.outcome === "fail" || s.outcome === "warn");
    const good = steps.filter((s) => s.outcome === "pass");
    reasons = (verdict === "ok" ? good : risky.length ? risky : good).map((s) => s.label);
    const contact = inv.alerts?.[0]?.contacts;
    if (contact?.phone) callback = { name: contact.full_name, phone: contact.phone };
    counterpartyId = counterpartyId ?? inv.counterparty_id;
  } else {
    // 2. Sinon : vérification éclair de l'expéditeur + lecture des en-têtes.
    const check = await quickCheck(orgId, email.from_address);
    if ("error" in check) {
      reasons.push("Nous n'avons pas pu identifier l'expéditeur avec certitude.");
    } else {
      verdict = check.verdict;
      reasons = check.reasons.map((r) => r.text);
      callback = check.callback;
      if (!counterpartyId && check.counterparty) counterpartyId = check.counterparty.id;
    }
    const h = (email.headers ?? {}) as Record<string, unknown>;
    if (h.dmarc === "fail" || h.spf === "fail") {
      reasons.unshift("Le message n'est pas authentifié par le domaine de l'expéditeur (contrôle DMARC/SPF en échec).");
      if (verdict === "ok") verdict = "caution";
    }
    if (email.reply_to && email.reply_to.split("@")[1] !== email.from_address.split("@")[1]) {
      reasons.unshift(`Les réponses partiraient vers une autre adresse (${email.reply_to}) que celle de l'expéditeur.`);
      verdict = "danger";
    }
  }

  // Contact de rappel : celui de l'alerte, sinon le contact vérifié du tiers.
  if (!callback && counterpartyId) {
    const { data: c } = await supabase
      .from("contacts")
      .select("full_name, phone")
      .eq("organization_id", orgId)
      .eq("counterparty_id", counterpartyId)
      .eq("is_verified", true)
      .not("phone", "is", null)
      .limit(1)
      .maybeSingle();
    if (c?.phone) callback = { name: c.full_name, phone: c.phone };
  }

  reasons = [...new Set(reasons.map((r) => r.trim().replace(/\.?$/, ".")))].slice(0, 4);
  if (reasons.length < 2) {
    reasons.push(
      verdict === "ok"
        ? "Aucun signe d'usurpation ni de pression inhabituelle n'a été relevé."
        : "Les demandes d'argent ou de coordonnées par mail sont la première porte d'entrée des fraudes.",
    );
  }

  const callLine = callback
    ? `${callback.name} au ${callback.phone} (numéro vérifié dans Sentinelle)`
    : "votre interlocuteur habituel au numéro que vous connaissiez déjà (jamais celui indiqué dans le mail)";
  const action =
    verdict === "danger"
      ? `Ne payez rien, ne cliquez sur aucun lien et ne répondez pas à ce mail. Appelez ${callLine} pour vérifier.`
      : verdict === "caution"
        ? `Avant tout paiement ou changement de coordonnées bancaires, appelez ${callLine}.`
        : `Vous pouvez traiter ce message normalement. Pour tout changement de RIB, confirmez quand même en appelant ${callLine}.`;

  const sender = email.from_name ? `${email.from_name} <${email.from_address}>` : email.from_address;
  const body = [
    "Bonjour,",
    "",
    `Vous nous avez transféré le message « ${email.subject} » reçu de ${sender}.`,
    "",
    VERDICT_TITLE[verdict],
    ...(summary ? ["", summary] : []),
    "",
    "Pourquoi :",
    ...reasons.map((r) => `• ${r}`),
    "",
    "Ce qu'il faut faire :",
    action,
    "",
    "Un doute ? Transférez-nous n'importe quel mail à " + SENTINELLE_VERIFY_ADDRESS + " : réponse en moins d'une minute.",
    "",
    "Sentinelle",
    "Sachez à qui vous parlez et qui vous payez.",
  ].join("\n");

  const { data: reply, error } = await supabase
    .from("emails")
    .insert({
      organization_id: orgId,
      from_name: "Sentinelle",
      from_address: SENTINELLE_VERIFY_ADDRESS,
      subject: `Re: [À vérifier] ${email.subject}`,
      body_text: body,
      headers: { spf: "pass", dkim: "pass", dmarc: "pass", sentinelle_verdict: verdict } as NonNullable<Json>,
      received_at: new Date().toISOString(),
      is_read: false,
      to_addresses: email.to_addresses.length ? email.to_addresses : [session.member.email],
    })
    .select("id")
    .single();
  if (error || !reply) return { ok: false, error: "Sentinelle n'a pas pu répondre. Réessayez dans un instant." };

  // Pas de publishEvent ici : la réponse de Sentinelle ne doit pas être analysée.
  revalidatePath("/demo/mail");
  return { ok: true, replyId: reply.id, verdict };
}
