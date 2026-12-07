import type { Connector } from "./connector";

/**
 * Connecteurs disponibles (format propre à un outil → modèle pivot), utilisés par
 * `POST /api/v1/webhooks/{connecteur}`. Aucun pour l'instant : les outils envoient le
 * format pivot sur `POST /api/v1/events`. À venir : hubspot, pennylane, gmail, outlook…
 */
export const CONNECTORS: Record<string, Connector> = {};
