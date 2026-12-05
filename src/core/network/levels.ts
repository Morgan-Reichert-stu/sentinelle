/** Niveaux de certification affichés partout. */
export const LEVELS = [
  { level: 0, name: "Non certifiée", short: "Non certifiée", description: "Page créée, aucune preuve fournie." },
  { level: 1, name: "Entreprise identifiée", short: "Niveau 1", description: "SIREN vérifié au registre des entreprises." },
  { level: 2, name: "Domaine certifié", short: "Niveau 2", description: "Contrôle prouvé d'au moins un domaine de messagerie." },
  { level: 3, name: "Coordonnées bancaires certifiées", short: "Niveau 3", description: "IBAN prouvé par la banque." },
  { level: 4, name: "Dirigeant vérifié", short: "Niveau 4", description: "Le déclarant est le représentant légal inscrit au registre." },
] as const;
