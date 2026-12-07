/**
 * Résultat commun des actions serveur appelées par un formulaire (`useActionState`).
 * Une erreur attendue (champ invalide, droit manquant, base indisponible) se renvoie
 * dans `error` avec une phrase courte en français : on ne lance pas d'exception, sinon
 * la personne voit la page d'erreur au lieu du message.
 *
 * Exemple : `type InviteState = ActionResult<{ link?: string }>;`
 */
export type ActionResult<Extra extends object = Record<never, never>> = ({ error?: string; ok?: string } & Extra) | undefined;

/** Raccourcis pour écrire `return fail("…")` / `return done("…")` dans une action. */
export const fail = (error: string) => ({ error }) as const;
export const done = (ok: string) => ({ ok }) as const;
