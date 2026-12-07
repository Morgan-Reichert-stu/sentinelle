/**
 * Met à jour la liste noire de réseaux (table network_blocklist) à partir de listes publiques.
 *   node --env-file=.env.local --experimental-strip-types scripts/shield-blocklist.ts [--sources tor,vpn]
 * Sources :
 *   tor : sorties du réseau Tor publiées par le projet Tor (check.torproject.org/torbulkexitlist)
 *   vpn : plages IPv4 de fournisseurs VPN et d'hébergeurs, liste communautaire X4BNet (github.com/X4BNet/lists_vpn)
 * Chaque source est remplacée en entier à chaque passage (les plages retirées de la liste sont débloquées).
 * À lancer chaque jour (tâche planifiée) en production.
 */
import { createClient } from "@supabase/supabase-js";

const SOURCES: Record<string, { url: string; reason: string; toCidr: (line: string) => string | null }> = {
  tor: {
    url: "https://check.torproject.org/torbulkexitlist",
    reason: "tor",
    toCidr: (l) => (/^\d+\.\d+\.\d+\.\d+$/.test(l) ? `${l}/32` : null),
  },
  vpn: {
    url: "https://raw.githubusercontent.com/X4BNet/lists_vpn/main/output/vpn/ipv4.txt",
    reason: "vpn",
    toCidr: (l) => (/^\d+\.\d+\.\d+\.\d+(\/\d{1,2})?$/.test(l) ? (l.includes("/") ? l : `${l}/32`) : null),
  },
};

const arg = process.argv.indexOf("--sources");
const wanted = (arg > 0 ? process.argv[arg + 1] : "tor,vpn").split(",").filter((s) => s in SOURCES);

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });

for (const name of wanted) {
  const src = SOURCES[name];
  const res = await fetch(src.url, { signal: AbortSignal.timeout(30_000) });
  if (!res.ok) {
    console.error(`✗ ${name} : téléchargement impossible (${res.status})`);
    continue;
  }
  const cidrs = [...new Set((await res.text()).split(/\r?\n/).map((l) => src.toCidr(l.trim())).filter((c): c is string => !!c))];
  if (cidrs.length < 10) {
    console.error(`✗ ${name} : liste suspecte (${cidrs.length} entrées), rien n'est remplacé`);
    continue;
  }
  const source = `${name}-public-list`;
  await db.from("network_blocklist").delete().eq("source", source);
  for (let i = 0; i < cidrs.length; i += 1000) {
    const { error } = await db.from("network_blocklist").upsert(
      cidrs.slice(i, i + 1000).map((cidr) => ({ cidr, source, reason: src.reason })),
      { onConflict: "cidr", ignoreDuplicates: true },
    );
    if (error) throw new Error(`${name} : ${error.message}`);
  }
  console.log(`✓ ${name} : ${cidrs.length} plages bloquées`);
}
