/**
 * REGISTRE DES ENTREPRISES — MODE DÉMO.
 * En production : API Sirene (INSEE) pour l'identité et Registre national des
 * entreprises (INPI) pour les dirigeants. Ici, un petit jeu de données fictif.
 */
export type RegistryEntry = {
  siren: string;
  name: string;
  legalForm: string;
  address: string;
  activity: string;
  createdOn: string;
  representatives: string[];
};

const ENTRIES: RegistryEntry[] = [
  { siren: "912345675", name: "Nova Services", legalForm: "SAS", address: "18 rue de la République, 69002 Lyon", activity: "Conseil pour les affaires et autres conseils de gestion", createdOn: "2019-03-12", representatives: ["Camille Laurent"] },
  { siren: "812456788", name: "Transports Rapides du Rhône", legalForm: "SAS", address: "4 avenue des Frères Lumière, 69200 Vénissieux", activity: "Transports routiers de fret de proximité", createdOn: "2015-06-01", representatives: ["Karim Mansouri"] },
  { siren: "833123458", name: "CloudNet Solutions", legalForm: "SAS", address: "12 rue du Faubourg, 75010 Paris", activity: "Édition de logiciels applicatifs", createdOn: "2017-11-20", representatives: ["Nadia Benali"] },
  { siren: "792456121", name: "Bureau Plus Fournitures", legalForm: "SARL", address: "75 cours Émile Zola, 69100 Villeurbanne", activity: "Commerce de gros de fournitures de bureau", createdOn: "2013-02-08", representatives: ["Olivier Marchand"] },
  { siren: "841339716", name: "Clean & Net Services", legalForm: "SARL", address: "9 rue Paul Bert, 69003 Lyon", activity: "Nettoyage courant des bâtiments", createdOn: "2018-09-17", representatives: ["Sandrine Lopez"] },
  // Entreprises fictives libres, pour tester l'inscription en démo
  { siren: "904123577", name: "Atelier Bois & Compagnie", legalForm: "SARL", address: "3 rue des Artisans, 38000 Grenoble", activity: "Travaux de menuiserie bois", createdOn: "2021-04-06", representatives: ["Lucas Perrin"] },
  { siren: "881234561", name: "Pharmacie des Tilleuls", legalForm: "SELARL", address: "22 place du Marché, 69300 Caluire-et-Cuire", activity: "Commerce de détail de produits pharmaceutiques", createdOn: "2020-01-15", representatives: ["Claire Dumont"] },
  { siren: "793456120", name: "Imprimerie Lumen", legalForm: "SAS", address: "8 quai Rambaud, 69002 Lyon", activity: "Imprimerie de labeur", createdOn: "2013-05-27", representatives: ["Mehdi Larbi", "Sarah Klein"] },
];

export function lookupRegistry(siren: string): RegistryEntry | null {
  return ENTRIES.find((e) => e.siren === siren) ?? null;
}
