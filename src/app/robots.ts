import type { MetadataRoute } from "next";

/**
 * Les moteurs de recherche honnêtes respectent ces interdictions. Les robots d'attaque, eux, lisent ce
 * fichier pour y chercher des adresses intéressantes : celles listées ici sont des pièges (src/core/security).
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/demo/", "/v2/", "/site/illustrations/", "/admin-backup/", "/api/internal/", "/db-backup/", "/internal/"],
      },
    ],
  };
}
