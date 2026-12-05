import "server-only";
import { env } from "@/lib/env";
import type { Signal } from "@/ai/types";
import type { Tool } from "./types";
import { deconfuse, domainOf, FREE_EMAIL_PROVIDERS, levenshtein, splitDomain } from "./lib/strings";

const normalizeName = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

/** Le domaine `candidate` imite-t-il `known` ? */
function imitates(candidate: string, known: string): boolean {
  if (candidate === known) return false;
  const a = splitDomain(candidate);
  const b = splitDomain(known);
  if (!a.label || !b.label) return false;
  if (a.label === b.label) return true; // même nom, autre extension (.fr -> .co)
  const da = deconfuse(a.label);
  const db = deconfuse(b.label);
  if (da === db) return true; // homoglyphes (0/o, rn/m…)
  if (b.label.length >= 5 && levenshtein(da, db) <= 2) return true; // faute de frappe
  if (b.label.length >= 5 && da.includes(db)) return true; // ex. nova-services-direction
  return false;
}

/**
 * VÉRIFICATION DE L'EXPÉDITEUR : est-ce bien qui il prétend être ?
 * Domaine connu, domaine sosie, usurpation d'un collègue, adresse de réponse,
 * authentification SPF/DKIM/DMARC.
 */
export const checkSender: Tool = {
  name: "check_sender",
  label: "Vérification de l'expéditeur",
  appliesTo: (s) => s.kind === "email" && !!s.email,
  async run({ ai, situation }) {
    const email = situation.email!;
    const signals: Signal[] = [];
    const from = email.from_address.toLowerCase();
    const domain = domainOf(from);
    const [org, counterparties, members] = await Promise.all([ai.organization(), ai.counterparties(), ai.members()]);
    const orgDomains = org?.email_domains ?? [];

    // 1. Usurpation d'un membre de l'équipe
    const claimed = members.find((m) => email.from_name && normalizeName(m.full_name) === normalizeName(email.from_name));
    if (claimed && !orgDomains.includes(domain)) {
      situation.claimedMember = claimed;
      signals.push({
        code: "identity.member_impersonation",
        outcome: "risk",
        label: `Se présente comme ${claimed.full_name} (${claimed.job_title ?? "membre de l'équipe"}) depuis une adresse extérieure`,
      });
    }

    // 2. Domaine : interne, connu, sosie, grand public ou inconnu
    if (orgDomains.includes(domain)) {
      signals.push({ code: "sender.internal", outcome: "pass", label: "Expéditeur interne à l'entreprise" });
      const m = members.find((x) => x.email.toLowerCase() === from);
      if (m) situation.claimedMember = m;
    } else {
      const known = counterparties.find((c) => c.email_domains.includes(domain));
      if (known) {
        situation.counterparty = known;
        signals.push({
          code: "sender.known",
          outcome: "pass",
          label: `Domaine habituel de ${known.name} (tiers connu depuis ${new Date(known.created_at).getFullYear()})`,
        });
        const contact = await ai.contactByEmail(from);
        if (contact) signals.push({ code: "sender.known_contact", outcome: "pass", label: `Contact connu : ${contact.full_name}` });
      } else {
        const candidates = [
          ...orgDomains.map((d) => ({ domain: d, name: org?.name ?? "votre entreprise", cp: null })),
          ...counterparties.flatMap((c) => c.email_domains.map((d) => ({ domain: d, name: c.name, cp: c }))),
        ];
        const twin = candidates.find((k) => imitates(domain, k.domain));
        if (twin) {
          if (twin.cp) situation.counterparty = twin.cp;
          signals.push({
            code: "domain.lookalike",
            outcome: "risk",
            label: `Domaine « ${domain} » ≠ « ${twin.domain} » de ${twin.name} (domaine sosie)`,
            detail: { domain, imitated: twin.domain },
          });
        } else if (FREE_EMAIL_PROVIDERS.has(domain)) {
          signals.push({ code: "domain.free_provider", outcome: "risk", label: `Adresse de messagerie grand public (${domain})` });
        } else {
          signals.push({ code: "email.unknown_sender", outcome: "risk", label: "Expéditeur inconnu : aucun contact ni tiers enregistré" });
        }
      }
    }

    // 3. Adresse de réponse détournée
    if (email.reply_to && domainOf(email.reply_to) !== domain) {
      signals.push({ code: "email.reply_to_mismatch", outcome: "risk", label: `Les réponses partiraient vers ${email.reply_to}` });
    }

    // 4. Authentification technique du mail
    const h = (email.headers ?? {}) as Record<string, unknown>;
    const failed = (["spf", "dkim", "dmarc"] as const).filter((k) => h[k] === "fail" || h[k] === "softfail");
    if (failed.length) {
      signals.push({ code: "email.auth_failed", outcome: "risk", label: `Authentification ${failed.map((f) => f.toUpperCase()).join(" / ")} en échec` });
    } else if (h.spf === "pass" && h.dkim === "pass" && h.dmarc === "pass") {
      signals.push({ code: "email.auth_ok", outcome: "pass", label: "SPF, DKIM et DMARC valides" });
    }
    return signals;
  },
};

/** Âge du domaine via RDAP (registre public), avec repli sur les en-têtes simulés de la démo. */
async function domainAgeDays(domain: string, headers: Record<string, unknown>): Promise<number | null> {
  if (typeof headers.domain_created_days === "number") return headers.domain_created_days;
  if (!env.ENABLE_RDAP) return null;
  try {
    const res = await fetch(`https://rdap.org/domain/${encodeURIComponent(domain)}`, { signal: AbortSignal.timeout(3000) });
    if (!res.ok) return null;
    const data = (await res.json()) as { events?: { eventAction: string; eventDate: string }[] };
    const reg = data.events?.find((e) => e.eventAction === "registration")?.eventDate;
    return reg ? Math.floor((Date.now() - new Date(reg).getTime()) / 86_400_000) : null;
  } catch {
    return null;
  }
}

export const checkDomain: Tool = {
  name: "check_domain",
  label: "Âge et historique du domaine",
  appliesTo: (s) => s.kind === "email" && !!s.email,
  async run({ ai, rules, situation }) {
    const email = situation.email!;
    const domain = domainOf(email.from_address);
    if (FREE_EMAIL_PROVIDERS.has(domain)) return [];
    const org = await ai.organization();
    const knownDomain = org?.email_domains.includes(domain) || situation.counterparty?.email_domains.includes(domain);
    if (knownDomain) return [];

    const age = await domainAgeDays(domain, (email.headers ?? {}) as Record<string, unknown>);
    if (age == null) return [{ code: "domain.age_unknown", outcome: "info", label: `Âge du domaine « ${domain} » inconnu` }];
    const max = rules.param("domain.young", "maxAgeDays", 30);
    return age < max
      ? [{ code: "domain.young", outcome: "risk", label: `Domaine créé il y a ${age} jour${age > 1 ? "s" : ""}`, detail: { age } }]
      : [{ code: "domain.established", outcome: "pass", label: `Domaine existant depuis ${Math.round(age / 30)} mois` }];
  },
};
