/** Niveaux de vigilance proposés aux entreprises (seuil d'alerte sur 100). */
export const VIGILANCE = [
  { id: "relaxed", label: "Détendu", threshold: 55, text: "Seules les situations clairement dangereuses vous interrompent. Pour les équipes très sollicitées." },
  { id: "balanced", label: "Équilibré", threshold: 40, text: "Le réglage recommandé : la combinaison de plusieurs signaux déclenche une alerte.", recommended: true },
  { id: "strict", label: "Strict", threshold: 25, text: "Le moindre doute est signalé. Utile après une tentative de fraude ou en période sensible." },
] as const;

export function vigilanceFor(threshold: number) {
  return VIGILANCE.find((v) => v.threshold === threshold) ?? null;
}
