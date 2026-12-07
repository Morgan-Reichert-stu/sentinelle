const eurFmt = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });
const eurCompact = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });

export const eur = (n: number | string | null | undefined) => eurFmt.format(Number(n ?? 0));
export const eurRound = (n: number | string | null | undefined) => eurCompact.format(Number(n ?? 0));

export function shortDate(d: string | Date) {
  return new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

export function longDate(d: string | Date) {
  return new Date(d).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

/** « 05/12/2026 » */
export function numericDate(d: string | Date) {
  return new Date(d).toLocaleDateString("fr-FR");
}

/** « 5 décembre 2026 » */
export function fullDate(d: string | Date) {
  return new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
}

/** « décembre 2026 » */
export function monthYear(d: string | Date) {
  return new Date(d).toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
}

/** « 14:32 » */
export function timeOfDay(d: string | Date) {
  return new Date(d).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}

/** « 05/12/2026 14:32 » */
export function shortDateTime(d: string | Date) {
  return new Date(d).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" });
}

/** Nombre avec séparateur des milliers : « 12 345 ». */
export function num(n: number) {
  return n.toLocaleString("fr-FR");
}

export function dateTime(d: string | Date) {
  return new Date(d).toLocaleString("fr-FR", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

/** "14:32" aujourd'hui, "hier", sinon "3 déc." */
export function smartTime(d: string | Date) {
  const date = new Date(d);
  const now = new Date();
  const days = Math.floor((now.setHours(0, 0, 0, 0) - new Date(date).setHours(0, 0, 0, 0)) / 86_400_000);
  if (days <= 0) return timeOfDay(date);
  if (days === 1) return "hier";
  if (days < 7) return date.toLocaleDateString("fr-FR", { weekday: "short" });
  return shortDate(date);
}

/** Reçu il y a moins de `minutes` minutes ? */
export function isRecent(d: string | Date, minutes: number) {
  return Date.now() - new Date(d).getTime() < minutes * 60_000;
}

/** Date ISO il y a `days` jours (pour les filtres de requêtes). */
export function daysAgoIso(days: number) {
  return new Date(Date.now() - days * 86_400_000).toISOString();
}
