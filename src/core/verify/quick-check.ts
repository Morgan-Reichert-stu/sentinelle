import "server-only";
import { deconfuse, FREE_EMAIL_PROVIDERS, levenshtein } from "@/ai/tools/lib/strings";
import { runCheck } from "@/core/integrations/checks";
import { channelHash, normalizeChannel } from "@/core/network/identity";
import { createAdminClient } from "@/lib/supabase/admin";
import { ibanCountry, isValidIban, normalizeIban } from "@/lib/iban";
import { ageLabel, domainAge } from "@/core/lookups/domain-age";
import { legalStatus } from "@/core/lookups/legal-notices";

/**
 * VÉRIFICATION ÉCLAIR (écran « Vérifier », pensé pour le téléphone) :
 * on colle un IBAN, une adresse mail, un numéro ou un site, sans préciser le tiers.
 *  1. on devine le type d'identifiant ;
 *  2. on cherche À QUI il appartient (entreprise certifiée du réseau, tiers connu) ;
 *  3. on réutilise les contrôles de l'API /v1/checks quand le tiers est trouvé ;
 *  4. on rend un verdict simple + l'action à faire (appeler le numéro de confiance…).
 * Lecture seule, déterministe, sans IA.
 */
export type QuickKind = "iban" | "email" | "domain" | "phone";
export type QuickVerdict = "ok" | "caution" | "danger";
export type QuickResult = {
  kind: QuickKind;
  display: string;
  verdict: QuickVerdict;
  title: string;
  reasons: { tone: "ok" | "warn" | "bad"; text: string }[];
  owner: { name: string; level: number; slug: string | null } | null;
  counterparty: { id: string; name: string } | null;
  callback: { name: string; phone: string } | null;
};

export function detectKind(raw: string): QuickKind | null {
  const s = raw.trim();
  const compact = s.replace(/\s/g, "").toUpperCase();
  if (/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(compact)) return "iban";
  if (/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(s)) return "email";
  if (/^(\+|00)?[\d\s.()-]{9,18}$/.test(s) && s.replace(/\D/g, "").length >= 9) return "phone";
  if (/^(https?:\/\/)?([a-z0-9-]+\.)+[a-z]{2,}(\/.*)?$/i.test(s)) return "domain";
  return null;
}

const normDomain = (s: string) => s.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, "");

/** Mention publique quand un IBAN ou un numéro appartient à une entreprise du réseau (jamais son nom). */
const PUBLIC_OWNER = "une entreprise vérifiée du réseau";

/**
 * `publicView` (essai sans compte du site, /api/try) : pour un IBAN ou un numéro de téléphone, le nom de
 * l'entreprise propriétaire n'est JAMAIS révélé (sinon l'essai public servirait d'annuaire inversé
 * « IBAN → entreprise »). La console connectée garde le comportement complet.
 */
export async function quickCheck(organizationId: string, raw: string, opts: { publicView?: boolean } = {}): Promise<QuickResult | { error: string }> {
  const kind = detectKind(raw);
  if (!kind) return { error: "Je ne reconnais pas ce format : collez un IBAN, une adresse mail, un numéro de téléphone ou un site." };
  const db = createAdminClient();
  const reasons: QuickResult["reasons"] = [];
  let owner: QuickResult["owner"] = null;
  let counterparty: QuickResult["counterparty"] = null;
  let danger = false;
  let caution = false;
  const bad = (t: string) => { reasons.push({ tone: "bad", text: t }); danger = true; };
  const warn = (t: string) => { reasons.push({ tone: "warn", text: t }); caution = true; };
  const ok = (t: string) => reasons.push({ tone: "ok", text: t });

  // Qui a certifié cet identifiant sur le Réseau Sentinelle ?
  const certifiedBy = async (k: "iban" | "domain" | "contact", value: string) => {
    const { data } = await db.from("org_channels").select("organization_id").eq("kind", k).eq("value_hash", channelHash(k, value)).eq("status", "verified").limit(1).maybeSingle();
    if (!data) return null;
    const { data: o } = await db.from("organizations").select("name, certification_level, slug").eq("id", data.organization_id).single();
    return o ? { name: o.name, level: o.certification_level, slug: o.slug } : null;
  };
  const reputation = async (k: "iban" | "email" | "domain" | "phone", value: string) => {
    const { data } = await db.rpc("lookup_identifier", { kind: k, raw: value });
    return data?.[0] ?? null;
  };

  let display = raw.trim();
  let checkInput: { iban?: string; email?: string } = {};

  if (kind === "iban") {
    const iban = normalizeIban(raw);
    display = iban.replace(/(.{4})/g, "$1 ").trim();
    if (!isValidIban(iban)) bad("IBAN invalide : la clé de contrôle est fausse (faute de frappe ou faux document).");
    else {
      owner = await certifiedBy("iban", iban);
      if (owner) ok(opts.publicView ? `IBAN déclaré par ${PUBLIC_OWNER} (niveau ${owner.level}).` : `IBAN certifié par la banque de ${owner.name} (niveau ${owner.level}).`);
      const { data: acc } = await db.from("bank_accounts").select("counterparty_id, verification, counterparties!inner(id, name, organization_id, country)").eq("iban", iban).eq("counterparties.organization_id", organizationId).limit(1).maybeSingle();
      if (acc) {
        const cp = acc.counterparties as unknown as { id: string; name: string; country: string };
        counterparty = { id: cp.id, name: cp.name };
        if (ibanCountry(iban) !== cp.country) warn(`IBAN ${ibanCountry(iban)} alors que ${cp.name} est basé en ${cp.country}.`);
      } else if (!owner) warn("Cet IBAN n'appartient à aucun de vos partenaires ni à une entreprise certifiée.");
      checkInput = { iban };
    }
  }

  if (kind === "email" || kind === "domain") {
    const email = kind === "email" ? raw.trim().toLowerCase() : null;
    const domain = email ? email.split("@")[1] : normDomain(raw);
    display = email ?? domain;
    owner = await certifiedBy("domain", normalizeChannel("domain", domain));
    if (owner) ok(`Domaine prouvé par ${owner.name} (niveau ${owner.level}).`);
    if (FREE_EMAIL_PROVIDERS.has(domain)) warn("Messagerie grand public : une entreprise écrit normalement depuis son propre domaine.");
    const { data: cps } = await db.from("counterparties").select("id, name, email_domains").eq("organization_id", organizationId);
    const exact = (cps ?? []).find((c) => c.email_domains.includes(domain));
    if (exact) counterparty = { id: exact.id, name: exact.name };
    // Sosie d'un domaine connu (un partenaire ou l'entreprise elle-même) ?
    if (!exact && !owner) {
      const { data: me } = await db.from("organizations").select("name, email_domains").eq("id", organizationId).single();
      const known = [...(cps ?? []).flatMap((c) => c.email_domains.map((d) => ({ d, name: c.name, id: c.id }))), ...(me?.email_domains ?? []).map((d) => ({ d, name: `${me!.name} (vous)`, id: "" }))];
      const twin = known.find((k) => k.d !== domain && (levenshtein(deconfuse(k.d), deconfuse(domain)) <= 2 || domain.includes(k.d.split(".")[0])));
      if (twin) {
        bad(`« ${domain} » imite « ${twin.d} », le domaine de ${twin.name}.`);
        if (twin.id) counterparty = { id: twin.id, name: twin.name };
      } else warn("Domaine inconnu : ni chez vos partenaires, ni certifié sur le réseau.");
    }
    // Âge du domaine (registre RDAP) : un sosie tout neuf est un indice fort
    if (!exact && !FREE_EMAIL_PROVIDERS.has(domain)) {
      const age = await domainAge(domain);
      const sim = age?.simulated ? " (simulé en démo)" : "";
      if (age && age.days < 30) bad(`Domaine créé ${ageLabel(age.days)}${sim} : les fraudeurs achètent un domaine juste avant l'attaque.`);
      else if (age && age.days >= 365) ok(`Domaine existant depuis ${ageLabel(age.days).replace("il y a ", "")} (registre des noms de domaine).`);
    }
    if (email) checkInput = { email };
    const rep = (email && (await reputation("email", email))) || (await reputation("domain", domain));
    if (rep?.status === "blacklisted") bad(`Signalé comme frauduleux par le réseau (${rep.fraud_reports} signalement${rep.fraud_reports > 1 ? "s" : ""}).`);
    else if (rep?.status === "suspect") warn("Déjà signalé comme suspect par une entreprise.");
  }

  if (kind === "phone") {
    const phone = normalizeChannel("contact", raw);
    display = raw.trim();
    owner = await certifiedBy("contact", phone);
    const { simSwapCheck, simLabel } = await import("@/core/lookups/sim-swap");
    const sim = await simSwapCheck(raw);
    if (sim && sim.kind !== "landline" && sim.kind !== "unavailable") {
      const l = simLabel(sim);
      if (l.tone === "bad") bad(l.text);
      else ok(l.text);
    }
    if (owner) ok(opts.publicView ? `Numéro de confiance déclaré par ${PUBLIC_OWNER}.` : `Numéro de confiance déclaré par ${owner.name}.`);
    else warn("Ce numéro n'est pas un numéro de confiance certifié : rappelez plutôt celui que vous connaissez déjà.");
    const rep = await reputation("phone", raw);
    if (rep?.status === "blacklisted") bad("Numéro signalé comme frauduleux par le réseau.");
  }

  if (kind === "iban") {
    const rep = await reputation("iban", normalizeIban(raw));
    if (rep?.status === "blacklisted") bad(`IBAN signalé comme frauduleux par le réseau (${rep.fraud_reports} signalement${rep.fraud_reports > 1 ? "s" : ""}).`);
    else if (rep?.status === "suspect") warn("IBAN déjà signalé comme suspect par une entreprise.");
  }

  // Tiers trouvé : contrôles détaillés existants (habitudes, certification du partenaire)
  if (counterparty && (checkInput.iban || checkInput.email)) {
    const { data: cp } = await db.from("counterparties").select("siren").eq("id", counterparty.id).single();
    const detailed = await runCheck(organizationId, { ...checkInput, counterparty: cp?.siren ? { siren: cp.siren } : { name: counterparty.name } });
    for (const s of detailed.signals) {
      // Déjà dit plus haut avec d'autres mots
      if (["counterparty.known", "iban.foreign_country", "domain.unknown_for_counterparty", "reputation.reported"].includes(s.code) || reasons.some((r) => r.text === s.label + ".")) continue;
      if (s.severity === "danger") bad(s.label + ".");
      else if (s.severity === "warning") warn(s.label + ".");
      else if (s.severity === "ok") ok(s.label + ".");
    }
  }

  // Annonces légales du tiers (BODACC)
  if (counterparty) {
    const { data: cpRow } = await db.from("counterparties").select("siren").eq("id", counterparty.id).single();
    const legal = await legalStatus(cpRow?.siren);
    const sim = legal?.simulated ? " (annonce simulée, démo)" : "";
    if (legal?.severity === "danger") bad(`${counterparty.name} : ${legal.summary}${sim}.`);
    else if (legal?.severity === "warning") warn(`${counterparty.name} : ${legal.summary}${sim}. Confirmez tout changement de RIB par téléphone.`);
    else if (legal?.severity === "info") warn(`${counterparty.name} : ${legal.summary}${sim}.`);
  }

  // Numéro de confiance à rappeler (jamais celui du message)
  let callback: QuickResult["callback"] = null;
  if (counterparty) {
    const { data: c } = await db.from("contacts").select("full_name, phone").eq("counterparty_id", counterparty.id).eq("is_verified", true).not("phone", "is", null).limit(1).maybeSingle();
    if (c?.phone) callback = { name: c.full_name, phone: c.phone };
  }
  // Le numéro de confiance lui-même : sa carte SIM a-t-elle changé récemment ?
  if (callback) {
    const { simSwapCheck } = await import("@/core/lookups/sim-swap");
    const sim = await simSwapCheck(callback.phone);
    if (sim?.kind === "recent_swap") warn(`La carte SIM du numéro de ${callback.name} a changé il y a ${sim.days} jour${sim.days > 1 ? "s" : ""} : confirmez par un autre moyen (mail connu, visite).${sim.simulated ? " (Simulé en démo.)" : ""}`);
  }

  const verdict: QuickVerdict = danger ? "danger" : caution ? "caution" : "ok";
  const hideOwner = opts.publicView && (kind === "iban" || kind === "phone");
  const who = hideOwner ? (owner ? PUBLIC_OWNER : null) : (owner?.name ?? counterparty?.name);
  const title =
    verdict === "danger"
      ? { iban: "Ne payez pas sur ce compte", email: "Ne faites pas confiance à cet expéditeur", domain: "Ne faites pas confiance à ce site", phone: "Ne rappelez pas ce numéro" }[kind]
      : verdict === "caution"
        ? "Prudence : vérifiez avant d'agir"
        : who ? (hideOwner ? `Fiable : déclaré par ${who}` : `Fiable : c'est bien ${who}`) : "Rien d'anormal détecté";
  if (!reasons.length) ok("Aucun signal d'alerte connu.");
  return { kind, display, verdict, title, reasons, owner: hideOwner ? null : owner, counterparty, callback };
}
