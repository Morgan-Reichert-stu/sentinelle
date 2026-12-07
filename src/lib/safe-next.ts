/**
 * Redirection après connexion : n'accepte qu'un chemin INTERNE à Sentinelle.
 * Refuse les variantes de redirection ouverte (`//evil.com`, `/\evil.com`, `/%5Cevil.com`,
 * tabulation ou retour à la ligne glissés dans l'adresse…). Renvoie « / » en cas de doute.
 */
const BASE = "http://x.invalid";

export function safeNext(next: string | null | undefined): string {
  if (typeof next !== "string" || next.length === 0 || next.length > 2048) return "/";
  if (!next.startsWith("/") || next.startsWith("//")) return "/";
  if (next.includes("\\")) return "/";
  // Caractères de contrôle (dont tabulation, retour à la ligne) et DEL
  if (/[\u0000-\u001f\u007f]/.test(next)) return "/";
  if (/%(5c|09|0a|0d|00)/i.test(next)) return "/";
  let url: URL;
  try {
    url = new URL(next, BASE);
  } catch {
    return "/";
  }
  if (url.origin !== BASE) return "/";
  const out = url.pathname + url.search + url.hash;
  // Après normalisation (« /./ », « /../ »), on revérifie le début
  return out.startsWith("/") && !out.startsWith("//") ? out : "/";
}
