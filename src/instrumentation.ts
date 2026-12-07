import type { Instrumentation } from "next";

/**
 * Observabilité minimale (sans service externe) : chaque erreur serveur non rattrapée est journalisée
 * avec la route, le type de requête et la référence (digest) affichée à l'utilisateur sur la page d'erreur.
 * Les journaux Vercel permettent ainsi de retrouver une erreur signalée par sa référence.
 * Ni corps de requête, ni en-têtes, ni cookies : aucune donnée personnelle dans les journaux.
 * Brancher un outil de suivi (Sentry…) ici le jour venu.
 */
export async function register() {}

export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  const err = error as Error & { digest?: string };
  console.error(
    JSON.stringify({
      level: "error",
      msg: "[requête] erreur serveur",
      digest: err.digest ?? null,
      name: err.name,
      message: err.message?.slice(0, 300),
      method: request.method,
      path: request.path.split("?")[0],
      routePath: context.routePath,
      routeType: context.routeType,
      renderSource: "renderSource" in context ? context.renderSource : undefined,
    }),
  );
};
