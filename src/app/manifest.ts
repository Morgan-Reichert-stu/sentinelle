import type { MetadataRoute } from "next";

/** Manifeste de l'application installable (PWA). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Sentinelle — le registre de confiance des entreprises",
    short_name: "Sentinelle",
    description: "Sachez à qui vous parlez, et à qui vous payez. Identité vérifiée, alertes expliquées, confirmation par le vrai partenaire.",
    start_url: "/?source=pwa",
    scope: "/",
    display: "standalone",
    display_override: ["window-controls-overlay", "standalone"],
    orientation: "any",
    background_color: "#0b1430",
    theme_color: "#0b1430",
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
      { name: "Vérifier un identifiant", short_name: "Vérifier", url: "/protection", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Annuaire des entreprises", short_name: "Annuaire", url: "/annuaire", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
