/** Libellés lisibles des codes INSEE (formes juridiques et sections d'activité les plus courantes). */
export const LEGAL_FORMS: Record<string, string> = {
  "5710": "SAS", "5720": "SASU", "5499": "SARL", "5498": "EURL", "5485": "SELARL", "5599": "SA", "5505": "SA",
  "5308": "SNC", "6540": "SCI", "6599": "Société civile", "6589": "Société civile de moyens", "5560": "SA",
  "9220": "Association", "5202": "SNC", "5385": "SELAS", "5785": "SELAS", "6316": "CUMA", "5785.": "SELAS",
};
export const NAF_SECTIONS: Record<string, string> = {
  A: "Agriculture, sylviculture et pêche", B: "Industries extractives", C: "Industrie manufacturière",
  D: "Énergie", E: "Eau, déchets et dépollution", F: "Construction", G: "Commerce, réparation automobile",
  H: "Transports et entreposage", I: "Hébergement et restauration", J: "Information et communication",
  K: "Finance et assurance", L: "Activités immobilières", M: "Activités spécialisées, scientifiques et techniques",
  N: "Services administratifs et de soutien", O: "Administration publique", P: "Enseignement",
  Q: "Santé humaine et action sociale", R: "Arts, spectacles et loisirs", S: "Autres activités de services",
  T: "Activités des ménages", U: "Activités extraterritoriales",
};
export const legalFormLabel = (code: string | null) => (code ? LEGAL_FORMS[code] ?? `Forme ${code}` : "—");
export const sectionLabel = (s: string | null) => (s ? NAF_SECTIONS[s] ?? s : "—");
