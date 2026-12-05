import "server-only";
import { LEVELS } from "@/core/network/levels";
import { partnerProfile } from "@/core/network/registry";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * BADGE « ENTREPRISE VÉRIFIÉE » — à poser sur le site d'une entreprise certifiée.
 *
 * Pourquoi il est difficile à usurper :
 *  - la vérification se fait TOUJOURS sur le serveur Sentinelle, jamais sur le site ;
 *  - le serveur juge à partir de l'origine envoyée par le NAVIGATEUR (en-tête Origin /
 *    Referer), qu'une page ne peut pas falsifier : un faux site qui copie le badge
 *    obtient « badge non valide sur ce site » ;
 *  - un clic mène à la fiche officielle, sur le domaine Sentinelle, qui liste les
 *    seuls sites autorisés et alerte si l'on vient d'ailleurs.
 * Seule limite : une simple image copiée n'interroge pas Sentinelle — d'où le réflexe
 * enseigné : « cliquez sur le badge ».
 */
export const MIN_BADGE_LEVEL = 2; // il faut au moins un domaine prouvé

export type BadgeStatus = "valid" | "foreign_site" | "unknown_site" | "not_eligible" | "not_found";

const strip = (host: string) => host.toLowerCase().replace(/^www\./, "").replace(/:\d+$/, "");
export const hostMatches = (host: string, domains: string[]) => {
  const h = strip(host);
  return domains.some((d) => h === d || h.endsWith(`.${d}`));
};

export async function badgeProfile(slug: string) {
  const { data } = await createAdminClient().from("organizations").select("id").eq("slug", slug).maybeSingle();
  return data ? partnerProfile(data.id) : null;
}

/** Date de la dernière preuve (domaine, IBAN, contact) : affichée « vérifiée le… ». */
export async function lastVerification(orgId: string) {
  const { data } = await createAdminClient().from("org_channels").select("verified_at").eq("organization_id", orgId).eq("status", "verified").order("verified_at", { ascending: false }).limit(1).maybeSingle();
  return data?.verified_at ?? null;
}

/** Statut du badge pour une page donnée (host = site qui affiche le badge, connu du navigateur). */
export async function badgeStatus(slug: string, host: string | null) {
  const p = await badgeProfile(slug);
  if (!p) return { status: "not_found" as BadgeStatus };
  const base = { name: p.name, level: p.level, levelLabel: LEVELS[Math.min(4, p.level)].name, profilePath: `/v/${slug}` };
  if (p.level < MIN_BADGE_LEVEL) return { status: "not_eligible" as BadgeStatus, ...base };
  if (!host) return { status: "unknown_site" as BadgeStatus, ...base };
  return { status: (hostMatches(host, p.domains) ? "valid" : "foreign_site") as BadgeStatus, ...base, host: strip(host) };
}

/** Hôte de la page appelante, d'après le navigateur. En démo seulement, un hôte simulé est accepté depuis le bureau simulé. */
export function callerHost(req: Request, demoHost: string | null) {
  const origin = req.headers.get("origin") ?? (() => {
    try {
      return new URL(req.headers.get("referer") ?? "").origin;
    } catch {
      return null;
    }
  })();
  const self = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  if (demoHost && process.env.DEMO_MODE === "true" && origin && new URL(origin).origin === new URL(self).origin) return demoHost;
  return origin ? new URL(origin).hostname : null;
}
