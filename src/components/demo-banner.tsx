import { env } from "@/lib/env";

/**
 * Bandeau de l'instance de DÉMONSTRATION (DEMO_MODE=true) : données fictives, vérifications simulées.
 * Affiché là où l'on pourrait saisir de vraies informations (connexion, inscription).
 * L'instance réelle (DEMO_MODE absent) ne l'affiche jamais et n'a aucune donnée de démo.
 */
export function DemoBanner() {
  if (!env.DEMO_MODE) return null;
  return (
    <p role="note" className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
      <span className="font-semibold">Version de démonstration.</span> Entreprises et données fictives, certaines vérifications sont simulées.
      N&apos;y saisissez pas de vraies informations bancaires ou personnelles.
    </p>
  );
}
