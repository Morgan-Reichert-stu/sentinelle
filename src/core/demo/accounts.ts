/**
 * Comptes de DÉMONSTRATION (base locale uniquement) — créés par `pnpm seed`.
 * La bascule rapide entre comptes n'est active que si DEMO_MODE=true.
 */
export const DEMO_PASSWORD = "Demo-Sentinelle-2026";

export const DEMO_ACCOUNTS = [
  { key: "nova", email: "demo@sentinelle.test", name: "Julien Moreau", company: "Nova Services", role: "Client : reçoit le faux mail" },
  { key: "nova2", email: "sophie@sentinelle.test", name: "Sophie Bernard", company: "Nova Services", role: "Comptable : une 2e personne connectée" },
  { key: "trr", email: "elodie@trr.test", name: "Élodie Faure", company: "Transports Rapides du Rhône", role: "Partenaire : confirme ou dément" },
  { key: "cabinet", email: "marc.roux@cabinet-fidelis.test", name: "Marc Roux", company: "Cabinet Fidelis Expertise", role: "Expert-comptable : suit son portefeuille" },
  { key: "banque", email: "claire.martin@banque-pro.test", name: "Claire Martin", company: "Banque Pro", role: "Banque : certifie à l'ouverture du compte" },
] as const;
