/**
 * Chiffres officiels de la fraude, avec leur source (vérifiés dans les documents d'origine).
 * Utilisés par le site vitrine et les pages de connexion / inscription.
 */
export const FRAUD_STATS = [
  { value: "+170 %", label: "de demandes d'assistance pour fraude au virement en 2025.", source: "Cybermalveillance.gouv.fr", href: "https://www.cybermalveillance.gouv.fr/medias/2026/03/CP-RA2026.pdf" },
  { value: "+45 %", label: "de piratages de comptes, 1re menace des professionnels.", source: "Cybermalveillance.gouv.fr", href: "https://www.cybermalveillance.gouv.fr/medias/2026/03/CP-RA2026.pdf" },
  { value: "85 %", label: "des ETI et grandes entreprises visées en un an.", source: "Allianz Trade, 2026", href: "https://www.allianz-trade.com/mon-espace-allianz-trade/publications/horizons/fraude_en_entreprise_risque_et_protection_renforcee.html" },
] as const;
