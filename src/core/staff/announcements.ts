import "server-only";
import { staffDb } from "./db";

/**
 * ANNONCES (bandeau) publiées par l'équipe : public (site), console, partenaires, ou une entreprise ('org:<id>').
 * Lecture mise en cache 30 s par audience.
 */
export type AnnouncementTone = "info" | "warning" | "incident";
export type Announcement = { id: string; audience: string; tone: AnnouncementTone; title: string; body: string | null; starts_at: string; ends_at: string | null };

export const ANNOUNCEMENT_TEMPLATES: { key: string; label: string; tone: AnnouncementTone; title: string; body: string }[] = [
  {
    key: "maintenance",
    label: "Maintenance programmée",
    tone: "info",
    title: "Maintenance programmée le [date] de [heure] à [heure]",
    body: "Sentinelle sera brièvement indisponible pendant une opération de maintenance. Vos données restent protégées. Pensez à vérifier vos virements importants avant ou après ce créneau.",
  },
  {
    key: "incident",
    label: "Incident en cours",
    tone: "incident",
    title: "Incident en cours : [service concerné]",
    body: "Nous constatons un ralentissement ou une indisponibilité de [service]. Nos équipes sont mobilisées. En attendant, vérifiez par téléphone, auprès d'un contact connu, toute demande de changement de coordonnées bancaires.",
  },
  {
    key: "restored",
    label: "Service rétabli",
    tone: "info",
    title: "Service rétabli",
    body: "L'incident de [date] est résolu. Les analyses en attente ont été relancées. Merci de votre patience.",
  },
  {
    key: "feature",
    label: "Nouvelle fonctionnalité",
    tone: "info",
    title: "Nouveau : [nom de la fonctionnalité]",
    body: "[Ce que la fonctionnalité permet, en une phrase]. Retrouvez-la dans [menu].",
  },
  {
    key: "action_required",
    label: "Action requise de votre part",
    tone: "warning",
    title: "Action requise : [ce qu'il faut faire]",
    body: "Pour garder votre protection active, [action] avant le [date]. Cela prend moins de [durée].",
  },
];

const cache = new Map<string, { at: number; list: Announcement[] }>();
const TTL = 30_000;

/**
 * Annonces en cours pour une audience. Pour la console et les partenaires, passer `orgId` ajoute les annonces
 * adressées à cette entreprise.
 */
export async function activeAnnouncements(audience: "public" | "console" | "partners", orgId?: string): Promise<Announcement[]> {
  const audiences = [audience, ...(orgId && audience !== "public" ? [`org:${orgId}`] : [])];
  const key = audiences.join("|");
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.list;
  const now = new Date().toISOString();
  const { data, error } = await staffDb()
    .from("announcements")
    .select("id, audience, tone, title, body, starts_at, ends_at")
    .in("audience", audiences)
    .lte("starts_at", now)
    .or(`ends_at.is.null,ends_at.gt.${now}`)
    .order("starts_at", { ascending: false })
    .limit(5);
  if (error) {
    console.error("[annonces] lecture impossible", error.message);
    return hit?.list ?? [];
  }
  const list = (data ?? []) as Announcement[];
  cache.set(key, { at: Date.now(), list });
  return list;
}
