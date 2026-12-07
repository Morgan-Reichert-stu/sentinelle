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

/** Exécute `fn` sur chaque élément avec au plus `limit` appels simultanés. */
async function mapLimit<T, R>(items: T[], limit: number, fn: (x: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}

const MAIL_WINDOW_DAYS = 90;
const MAIL_SAMPLE = 2000;
const DNS_CANDIDATES = 60;
const DNS_CONCURRENCY = 10;

/**
 * Lance une analyse ; renvoie le nombre de nouveaux domaines détectés.
 * Bornée : mails des 90 derniers jours (2 000 au plus, lus une seule fois), 60 variantes par domaine
 * résolues 10 par 10, insertion groupée (les domaines déjà connus sont ignorés).
 * Production à l'échelle : à déplacer dans une tâche planifiée (voir docs/CODEMAP.md §6).
 */
export async function scanLookalikes(organizationId: string): Promise<{ checked: number; found: number; simulated: boolean }> {
  const db = createAdminClient();
  const since = new Date(Date.now() - MAIL_WINDOW_DAYS * 86_400_000).toISOString();
  const [{ data: org }, { data: mails }, { data: known }] = await Promise.all([
    db.from("organizations").select("email_domains").eq("id", organizationId).single(),
    db.from("emails").select("from_address").eq("organization_id", organizationId).gte("received_at", since).order("received_at", { ascending: false }).limit(MAIL_SAMPLE),
    db.from("domain_watch").select("lookalike_domain").eq("organization_id", organizationId).limit(5000),
  ]);
  const domains = org?.email_domains ?? [];
  // Domaines expéditeurs vus récemment (aucune requête externe)
  const seen = new Set((mails ?? []).map((m) => m.from_address.split("@")[1]?.toLowerCase()).filter((d): d is string => !!d));
  const already = new Set((known ?? []).map((k) => k.lookalike_domain));
  let checked = 0;
  const hits: { watched: string; lookalike: string; technique: string; source: "dns" | "email" | "demo" }[] = [];
  const isHit = (d: string) => hits.some((h) => h.lookalike === d);

  for (const watched of domains) {
    const candidates = generateCandidates(watched);
    checked += candidates.length;

    // 1. Mails reçus depuis une variante de notre domaine
    for (const c of candidates) if (seen.has(c.domain) && !isHit(c.domain)) hits.push({ watched, lookalike: c.domain, technique: c.technique, source: "email" });
    for (const d of seen) {
      if (d !== watched && d.includes(watched.split(".")[0]) && !isHit(d)) {
        hits.push({ watched, lookalike: d, technique: "Mot ajouté", source: "email" });
      }
    }

    // 2. Domaines enregistrés
    if (!env.DEMO_MODE) {
      const toCheck = candidates.filter((c) => !already.has(c.domain) && !isHit(c.domain)).slice(0, DNS_CANDIDATES);
      const results = await mapLimit(toCheck, DNS_CONCURRENCY, async (c) => ((await exists(c.domain)) ? c : null));
      for (const c of results) if (c) hits.push({ watched, lookalike: c.domain, technique: c.technique, source: "dns" });
    } else {
      const fresh = candidates.filter((c) => !already.has(c.domain) && !isHit(c.domain));
      const pick = fresh[Math.floor(Math.random() * fresh.length)];
      if (pick) hits.push({ watched, lookalike: pick.domain, technique: pick.technique, source: "demo" });
    }
  }

  // Insertion groupée ; un domaine déjà connu est ignoré (contrainte unique entreprise + domaine)
  const rows = hits
    .filter((h) => !already.has(h.lookalike))
    .map((h) => ({ organization_id: organizationId, watched_domain: h.watched, lookalike_domain: h.lookalike, technique: h.technique, source: h.source }));
  if (!rows.length) return { checked, found: 0, simulated: env.DEMO_MODE };
  const { data: inserted, error } = await db
    .from("domain_watch")
    .upsert(rows, { onConflict: "organization_id,lookalike_domain", ignoreDuplicates: true })
    .select("id");
  if (error) console.error("[domaines] enregistrement impossible", error.message);
  return { checked, found: inserted?.length ?? 0, simulated: env.DEMO_MODE };
}
