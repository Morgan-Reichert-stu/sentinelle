import type { IncidentImpact, IncidentStatus } from "@/core/community/shared";
import type { PillTone } from "./ui";

/** Couleurs des pastilles de la partie Communauté (toujours accompagnées d'un libellé). */
export const IMPACT_TONE: Record<IncidentImpact, PillTone> = { minor: "amber", major: "red", critical: "red" };
export const INCIDENT_STATUS_TONE: Record<IncidentStatus, PillTone> = { investigating: "red", identified: "amber", monitoring: "blue", resolved: "green" };

/** Durée lisible entre deux dates (ou jusqu'à maintenant). */
export function duration(from: string, to: string | null, now = Date.now()) {
  const min = Math.max(0, Math.round(((to ? new Date(to).getTime() : now) - new Date(from).getTime()) / 60_000));
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  return h < 48 ? `${h} h ${String(min % 60).padStart(2, "0")}` : `${Math.floor(h / 24)} j ${h % 24} h`;
}
