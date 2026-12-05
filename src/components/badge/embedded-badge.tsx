"use client";

import { useEffect } from "react";

declare global {
  interface Window {
    SentinelleBadge?: { scan: () => void };
  }
}

/**
 * Pose le VRAI badge (script /badge.js), exactement comme sur le site d'un client.
 * `demoHost` (mode démo uniquement) simule le site qui l'affiche dans le bureau simulé.
 */
export function EmbeddedBadge({ slug, demoHost }: { slug: string; demoHost?: string }) {
  useEffect(() => {
    if (window.SentinelleBadge) return window.SentinelleBadge.scan();
    if (document.querySelector('script[src="/badge.js"]')) return; // déjà en cours de chargement : il balaiera la page
    const s = document.createElement("script");
    s.src = "/badge.js";
    s.async = true;
    document.body.appendChild(s);
  }, [slug, demoHost]);
  return <div key={`${slug}:${demoHost ?? ""}`} data-sentinelle-badge={slug} data-demo-host={demoHost} />;
}
