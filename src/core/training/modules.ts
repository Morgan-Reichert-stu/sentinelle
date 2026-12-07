/**
 * MINI-FORMATIONS — modules de 2 à 3 minutes. Ton bienveillant : on apprend
 * des réflexes, on ne cherche jamais de coupable.
 */
export type QuizQuestion = { q: string; options: string[]; answer: number; explain: string };
export type TrainingModule = {
  id: string;
  title: string;
  minutes: number;
  roles: ("Comptabilité" | "Direction" | "Toute l'équipe")[];
  pitch: string;
  clues: string[];
  reflex: string;
  quiz: QuizQuestion[];
};

export const MODULES: TrainingModule[] = [
  {
    id: "fake_rib",
    title: "Repérer un faux changement de RIB",
    minutes: 3,
    roles: ["Comptabilité"],
    pitch: "La fraude la plus coûteuse pour les PME : un « fournisseur » vous demande de payer sur un nouveau compte.",
    clues: [
      "L'adresse ressemble à celle du fournisseur, à une lettre près (« fournisseur-exemple.fr » devient « fournisseur-exempel.fr »).",
      "Le nouvel IBAN est dans un autre pays que le fournisseur.",
      "On vous presse : « avant vendredi », « sinon nous suspendons les livraisons ».",
      "On vous demande d'ignorer les anciennes coordonnées.",
    ],
    reflex: "Ne modifiez jamais un RIB sur la base d'un mail. Rappelez le fournisseur au numéro que VOUS connaissez déjà, ou demandez la confirmation via le Réseau Sentinelle.",
    quiz: [
      { q: "Un fournisseur habituel vous écrit qu'il a changé de banque. Que faites-vous en premier ?", options: ["Je mets à jour le RIB, c'est un fournisseur connu", "Je vérifie par un autre canal, au numéro déjà connu", "Je réponds au mail pour demander confirmation"], answer: 1, explain: "Répondre au mail, c'est répondre au fraudeur. Seul un canal déjà connu est fiable." },
      { q: "Quel indice est le plus révélateur ?", options: ["Le mail est poli", "L'adresse diffère d'une lettre du domaine habituel", "Le mail contient le logo du fournisseur"], answer: 1, explain: "Un logo se copie en 2 secondes ; un domaine sosie trahit l'usurpation." },
      { q: "Le mail insiste sur l'urgence. C'est…", options: ["Normal en fin de mois", "Un levier de manipulation classique", "La preuve que c'est sérieux"], answer: 1, explain: "L'urgence sert à vous empêcher de vérifier. Plus c'est pressé, plus il faut vérifier." },
    ],
  },
  {
    id: "ceo_fraud",
    title: "Déjouer la fraude au président",
    minutes: 3,
    roles: ["Direction", "Comptabilité"],
    pitch: "Quelqu'un se fait passer pour un dirigeant et réclame un virement urgent et confidentiel.",
    clues: [
      "Le message vient d'une adresse extérieure à l'entreprise, ou les réponses partent vers une messagerie personnelle.",
      "On vous demande le secret : « n'en parle à personne ».",
      "Le dirigeant est censé être en déplacement ou en congés, donc « injoignable ».",
      "Le montant et le bénéficiaire sont inhabituels.",
    ],
    reflex: "Aucun virement exceptionnel sans validation par un deuxième canal : appelez le dirigeant sur son numéro habituel. Une vraie direction ne vous reprochera jamais d'avoir vérifié.",
    quiz: [
      { q: "La directrice, en congés, vous demande un virement urgent et secret. Que faites-vous ?", options: ["J'exécute, c'est la directrice", "Je l'appelle sur son numéro habituel", "J'attends qu'elle renvoie un mail"], answer: 1, explain: "Le secret et l'urgence sont les deux signaux d'alarme. Un appel suffit à déjouer la fraude." },
      { q: "Où partent les réponses si « répondre à » est une adresse Gmail ?", options: ["Chez la directrice", "Chez le fraudeur", "Au service informatique"], answer: 1, explain: "Toujours regarder l'adresse de réponse : c'est souvent là que se cache le fraudeur." },
      { q: "Vérifier une demande de la direction, c'est…", options: ["Manquer de confiance", "Le bon réflexe, attendu de tous", "Une perte de temps"], answer: 1, explain: "Vérifier protège l'entreprise et vous protège personnellement." },
    ],
  },
  {
    id: "phishing",
    title: "Ne pas mordre à l'hameçon",
    minutes: 2,
    roles: ["Toute l'équipe"],
    pitch: "Un faux message de votre banque ou d'un service connu vous pousse à saisir vos identifiants.",
    clues: [
      "On annonce une suspension « sous 24 h » si vous n'agissez pas.",
      "Le lien mène vers un domaine qui n'est pas celui du service.",
      "On vous demande de « confirmer votre identité » ou vos codes.",
    ],
    reflex: "Ne cliquez pas. Ouvrez vous-même le site ou l'application habituelle. Votre banque ne vous demandera jamais vos identifiants par mail.",
    quiz: [
      { q: "Votre banque vous écrit : « accès suspendu sous 24 h, cliquez ici ». Vous…", options: ["Cliquez vite pour éviter la suspension", "Ouvrez vous-même l'application de la banque", "Transférez à un collègue pour avis"], answer: 1, explain: "En passant par le chemin habituel, vous évitez le faux site." },
      { q: "Un lien affiche « ma-banque.fr » mais pointe ailleurs. C'est…", options: ["Un bug", "Une technique d'hameçonnage", "Normal"], answer: 1, explain: "Le texte d'un lien peut mentir : survolez-le pour voir la vraie adresse." },
      { q: "Vous avez cliqué et saisi votre mot de passe. Que faire ?", options: ["Rien, ce n'est pas grave", "Changer le mot de passe et prévenir tout de suite", "Attendre de voir"], answer: 1, explain: "Réagir vite limite les dégâts. Prévenir n'est jamais une faute." },
    ],
  },
  {
    id: "lookalike",
    title: "Les domaines sosies",
    minutes: 2,
    roles: ["Toute l'équipe"],
    pitch: "Des fraudeurs enregistrent des domaines qui ressemblent au vôtre ou à ceux de vos partenaires.",
    clues: [
      "Une lettre oubliée, doublée ou inversée (« votre-entrepise.fr »).",
      "Une autre extension (« .co » au lieu de « .fr »).",
      "Un mot ajouté (« votre-entreprise-direction.com »).",
    ],
    reflex: "Lisez l'adresse complète de l'expéditeur, lettre par lettre, avant toute action sensible. Sentinelle surveille et vous alerte, mais l'œil humain reste le dernier rempart.",
    quiz: [
      { q: "Lequel de ces domaines imite « votre-entreprise.fr » ?", options: ["votre-entreprise.fr", "votre-entrepise.fr", "Aucun"], answer: 1, explain: "« entrepise » au lieu de « entreprise » : une seule lettre manque." },
      { q: "« votre-entreprise-direction.com » est…", options: ["Un domaine officiel de la direction", "Probablement un domaine sosie", "Un sous-domaine sûr"], answer: 1, explain: "Ajouter un mot rassurant est une technique fréquente." },
      { q: "Sentinelle détecte un domaine sosie du vôtre. Que faire ?", options: ["Ignorer", "Prévenir vos clients et le signaler", "Changer de nom d'entreprise"], answer: 1, explain: "Prévenir vos clients les protège avant que le fraudeur ne s'en serve." },
    ],
  },
  {
    id: "einvoice",
    title: "Facture électronique : les arnaques à connaître",
    minutes: 3,
    roles: ["Comptabilité", "Direction"],
    pitch: "Avec la réforme, toutes les entreprises reçoivent des factures électroniques. Les fraudeurs en profitent : fausses plateformes, faux « mises à jour » et factures avec un IBAN modifié.",
    clues: [
      "Un mail vous demande de « mettre à jour vos informations pour la facture électronique » via un lien : les plateformes agréées ne fonctionnent pas comme ça.",
      "Une facture arrive bien par votre plateforme, mais l'IBAN n'est pas celui que le fournisseur a certifié.",
      "On vous annonce un « changement de plateforme » qui imposerait de nouvelles coordonnées bancaires.",
      "Le montant ou le rythme de facturation sort des habitudes avec ce fournisseur.",
    ],
    reflex: "Une facture électronique valide n'est pas forcément légitime : la plateforme vérifie la forme, pas l'IBAN. Avant de payer un IBAN nouveau, vérifiez-le auprès du fournisseur par un canal connu, ou demandez la confirmation via Sentinelle.",
    quiz: [
      { q: "Une facture électronique arrive par votre plateforme agréée. Son IBAN est-il forcément le bon ?", options: ["Oui, la plateforme le garantit", "Non, la plateforme vérifie la forme, pas à qui appartient l'IBAN", "Oui, si le SIREN est correct"], answer: 1, explain: "Le compte d'un fournisseur peut être piraté sur sa plateforme : la facture est valide, mais l'IBAN est celui du fraudeur." },
      { q: "Un mail vous demande de vous reconnecter pour « activer la facture électronique ». C'est…", options: ["Une démarche obligatoire de la réforme", "Un hameçonnage classique qui surfe sur la réforme", "Un message de l'administration fiscale"], answer: 1, explain: "On choisit sa plateforme et on s'y connecte soi-même ; personne ne vous l'impose par un lien dans un mail." },
      { q: "Le fournisseur annonce un changement de plateforme ET de RIB. Que faites-vous ?", options: ["Je mets à jour les deux", "Je vérifie le nouveau RIB par un canal connu avant tout paiement", "Je paie l'ancien et le nouveau"], answer: 1, explain: "Changer de plateforme n'impose jamais de changer de banque. Un nouveau RIB se vérifie toujours." },
    ],
  },
];

export const moduleById = (id: string) => MODULES.find((m) => m.id === id);

/** Associe une alerte réelle au module correspondant, d'après ses constats. */
export function moduleForSignals(labels: string[]): TrainingModule {
  const text = labels.join(" ").toLowerCase();
  if (/identifiant|hameçon|lien/.test(text)) return moduleById("phishing")!;
  if (/se présente comme|absent|congés|confidential/.test(text)) return moduleById("ceo_fraud")!;
  if (/facture/.test(text)) return moduleById("einvoice")!;
  if (/rib|iban|coordonnées bancaires/.test(text)) return moduleById("fake_rib")!;
  return moduleById("lookalike")!;
}
