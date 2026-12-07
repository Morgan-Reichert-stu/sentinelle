import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Mise à jour de la liste noire de réseaux (table network_blocklist) depuis des listes publiques.
 * Partagé par la tâche planifiée (/api/cron/shield-blocklist) et le script manuel (scripts/shield-blocklist.ts).
 *   tor : sorties du réseau Tor publiées par le projet Tor
 *   vpn : plages IPv4 de fournisseurs VPN et d'hébergeurs, liste communautaire X4BNet (github.com/X4BNet/lists_vpn)
 * Chaque source est remplacée en entier ; une liste anormalement courte (téléchargement raté) ne remplace rien.
 */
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

export async function refreshBlocklist(db: SupabaseClient, sources = Object.keys(SOURCES)) {
  const report: Record<string, string> = {};
  for (const name of sources.filter((s) => s in SOURCES)) {
    const src = SOURCES[name];
    try {
      const res = await fetch(src.url, { signal: AbortSignal.timeout(20_000) });
      if (!res.ok) { report[name] = `téléchargement impossible (${res.status})`; continue; }
      const cidrs = [...new Set((await res.text()).split(/\r?\n/).map((l) => src.toCidr(l.trim())).filter((c): c is string => !!c))];
      if (cidrs.length < 10) { report[name] = `liste suspecte (${cidrs.length}), rien remplacé`; continue; }
      const source = `${name}-public-list`;
      await db.from("network_blocklist").delete().eq("source", source);
      for (let i = 0; i < cidrs.length; i += 1000) {
        const { error } = await db.from("network_blocklist").upsert(
          cidrs.slice(i, i + 1000).map((cidr) => ({ cidr, source, reason: src.reason })),
          { onConflict: "cidr", ignoreDuplicates: true },
        );
        if (error) throw new Error(error.message);
      }
      report[name] = `${cidrs.length} plages`;
    } catch (e) {
      report[name] = `erreur : ${e instanceof Error ? e.message : String(e)}`;
    }
  }
  return report;
}
