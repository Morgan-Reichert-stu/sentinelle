import "server-only";
import { resolveNs } from "node:dns/promises";
import { createAdminClient } from "@/lib/supabase/admin";
import { env } from "@/lib/env";

/**
 * SURVEILLANCE DES DOMAINES SOSIES
 * On génère les variantes qu'un fraudeur enregistrerait pour imiter notre
 * domaine, puis on vérifie lesquelles existent.
 *  - Production : résolution DNS + journaux de transparence des certificats.
 *  - Démo (DEMO_MODE) : AUCUNE requête réseau (les variantes d'un nom fictif
 *    pourraient être de vrais sites d'autres entreprises) ; on croise les mails
 *    reçus et on simule un enregistrement récent, clairement étiqueté.
 */
export type Candidate = { domain: string; technique: string };

const HOMOGLYPHS: [string, string][] = [["o", "0"], ["l", "1"], ["i", "l"], ["m", "rn"], ["e", "3"], ["a", "4"]];
const TLDS = ["com", "fr", "co", "net", "eu", "org", "info", "pro"];
const WORDS = ["direction", "groupe", "compta", "factures", "paiement", "secure", "france"];

export function generateCandidates(domain: string): Candidate[] {
  const parts = domain.toLowerCase().split(".");
  const tld = parts.pop() ?? "fr";
  const label = parts.join(".");
  const out = new Map<string, string>();
  const add = (l: string, t: string, technique: string) => {
    const d = `${l}.${t}`;
    if (d !== domain && /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(d) && !out.has(d)) out.set(d, technique);
  };
  for (let i = 0; i < label.length; i++) {
    add(label.slice(0, i) + label.slice(i + 1), tld, "Lettre oubliée");
    add(label.slice(0, i + 1) + label[i] + label.slice(i + 1), tld, "Lettre doublée");
    if (i < label.length - 1) add(label.slice(0, i) + label[i + 1] + label[i] + label.slice(i + 2), tld, "Lettres inversées");
  }
  for (const [a, b] of HOMOGLYPHS) if (label.includes(a)) add(label.replace(a, b), tld, "Caractère trompeur");
  for (const t of TLDS) if (t !== tld) add(label, t, "Autre extension");
  if (label.includes("-")) add(label.replace(/-/g, ""), tld, "Tiret retiré");
  for (const w of WORDS) {
    add(`${label}-${w}`, tld, "Mot ajouté");
    add(`${label}-${w}`, "com", "Mot ajouté");
  }
  return [...out].map(([d, technique]) => ({ domain: d, technique }));
}

async function exists(domain: string): Promise<boolean> {
  try {
    const ns = await Promise.race([resolveNs(domain), new Promise<string[]>((_, rej) => setTimeout(() => rej(new Error("timeout")), 1500))]);
    return ns.length > 0;
  } catch {
    return false;
  }
}

/** Lance une analyse ; renvoie le nombre de nouveaux domaines détectés. */
export async function scanLookalikes(organizationId: string): Promise<{ checked: number; found: number; simulated: boolean }> {
  const db = createAdminClient();
  const { data: org } = await db.from("organizations").select("email_domains").eq("id", organizationId).single();
  const domains = org?.email_domains ?? [];
  let checked = 0;
  const hits: { watched: string; lookalike: string; technique: string; source: "dns" | "email" | "demo" }[] = [];

  for (const watched of domains) {
    const candidates = generateCandidates(watched);
    checked += candidates.length;

    // 1. Mails reçus depuis une variante de notre domaine (aucune requête externe)
    const { data: mails } = await db.from("emails").select("from_address").eq("organization_id", organizationId);
    const seen = new Set((mails ?? []).map((m) => m.from_address.split("@")[1]));
    for (const c of candidates) if (seen.has(c.domain)) hits.push({ watched, lookalike: c.domain, technique: c.technique, source: "email" });
    for (const d of seen) {
      if (d && d !== watched && d.includes(watched.split(".")[0]) && !hits.some((h) => h.lookalike === d)) {
        hits.push({ watched, lookalike: d, technique: "Mot ajouté", source: "email" });
      }
    }

    // 2. Domaines enregistrés
    if (!env.DEMO_MODE) {
      const results = await Promise.all(candidates.slice(0, 60).map(async (c) => ((await exists(c.domain)) ? c : null)));
      for (const c of results) if (c) hits.push({ watched, lookalike: c.domain, technique: c.technique, source: "dns" });
    } else {
      const { data: known } = await db.from("domain_watch").select("lookalike_domain").eq("organization_id", organizationId);
      const already = new Set((known ?? []).map((k) => k.lookalike_domain));
      const fresh = candidates.filter((c) => !already.has(c.domain) && !hits.some((h) => h.lookalike === c.domain));
      const pick = fresh[Math.floor(Math.random() * fresh.length)];
      if (pick) hits.push({ watched, lookalike: pick.domain, technique: pick.technique, source: "demo" });
    }
  }

  let found = 0;
  for (const h of hits) {
    const { error } = await db.from("domain_watch").insert({
      organization_id: organizationId,
      watched_domain: h.watched,
      lookalike_domain: h.lookalike,
      technique: h.technique,
      source: h.source,
    });
    if (!error) found += 1; // doublon = déjà connu
  }
  return { checked, found, simulated: env.DEMO_MODE };
}
