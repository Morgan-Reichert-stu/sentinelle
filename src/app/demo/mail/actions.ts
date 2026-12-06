"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requirePermission } from "@/core/auth/session";
import { publishEvent } from "@/core/events/bus";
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
