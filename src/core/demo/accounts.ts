/**
 * Comptes de DÉMONSTRATION (base locale uniquement) — créés par `pnpm seed`.
 * La bascule rapide entre comptes n'est active que si DEMO_MODE=true.
 */
export const DEMO_PASSWORD = "Demo-Sentinelle-2026";

export const DEMO_ACCOUNTS = [
  { key: "nova", email: "demo@sentinelle.test", name: "Julien Moreau", company: "Nova Services", role: "Client — reçoit le faux mail" },
  { key: "trr", email: "elodie@trr.test", name: "Élodie Faure", company: "Transports Rapides du Rhône", role: "Partenaire — confirme ou dément" },
] as const;
