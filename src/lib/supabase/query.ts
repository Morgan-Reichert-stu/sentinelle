/**
 * Aides de lecture Supabase, sans `server-only` (fonctions pures sur le résultat).
 *
 * - `must(await requête)` : renvoie `data`, ou lance une erreur si la base a répondu
 *   une erreur. Ainsi une panne de base ne se déguise jamais en liste vide ou en
 *   « Alerte introuvable ». Le message lancé reste générique (jamais le texte brut
 *   de la base, qui part seulement dans les journaux du serveur).
 * - `one(relation)` : une relation jointe (`counterparties(name)`) est typée tantôt
 *   objet, tantôt tableau ; `one` rend l'objet (ou null) sans `as unknown as`.
 */

type Result<T> = { data: T; error: { message: string; code?: string } | null };

export class DatabaseError extends Error {
  readonly code?: string;
  constructor(context: string, code?: string) {
    super(`La base de données n'a pas répondu (${context}). Réessayez dans un instant.`);
    this.name = "DatabaseError";
    this.code = code;
  }
}

/** `data` de la requête, ou une `DatabaseError` si la base a renvoyé une erreur. */
export function must<T>(result: Result<T>, context = "lecture"): T {
  if (result.error) {
    console.error(`[supabase] ${context}:`, result.error.message);
    throw new DatabaseError(context, result.error.code);
  }
  return result.data;
}

/** Premier élément d'une relation jointe (objet, tableau ou rien). */
export function one<T>(relation: T | T[] | null | undefined): T | null {
  if (relation == null) return null;
  return Array.isArray(relation) ? (relation[0] ?? null) : relation;
}
