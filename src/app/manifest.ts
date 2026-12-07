import type { MetadataRoute } from "next";

/** Manifeste de l'application installable (PWA). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Sentinelle : le registre de confiance des entreprises",
    short_name: "Sentinelle",
    description: "Ne payez plus jamais un escroc. Faux RIB, faux patron, faux fournisseur : Sentinelle les repère avant le virement. Conçu en France pour les TPE et PME.",
    start_url: "/?source=pwa",
    scope: "/",
    display: "standalone",
    display_override: ["window-controls-overlay", "standalone"],
    orientation: "any",
    background_color: "#ffffff",
    theme_color: "#1a56cf",
    lang: "fr",
    dir: "ltr",
    categories: ["business", "finance", "security", "productivity"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "À traiter", short_name: "À traiter", url: "/a-traiter?f=mine", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Vérifier un identifiant", short_name: "Vérifier", url: "/verifier", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Annuaire des entreprises", short_name: "Annuaire", url: "/annuaire", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
