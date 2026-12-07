/**
 * JOURNAL DES NOUVEAUTÉS (page publique /nouveautes).
 *
 * Construit à partir du VRAI historique git (`git log --since=2026-12-01`), une entrée par changement utile
 * pour une entreprise. Écarté : documentation, essais de polices et de fonds, déploiement, logo, ce qui ne
 * concerne que l'instance de démonstration (bureau simulé, visite, connexion rapide), et ce qui est simulé
 * en démo sans équivalent réel (changement de carte SIM, attestation URSSAF, connexion ProConnect).
 * Règle : aucune entrée inventée. Pour en ajouter une, partir d'un commit réel et garder sa date.
 */

export type NouveauteCategory = "Protection" | "Vérification" | "Sécurité des comptes" | "Site" | "Partenaires";

export type Nouveaute = {
  /** Date du commit, au format AAAA-MM-JJ. */
  date: string;
  title: string;
  text: string;
  category: NouveauteCategory;
};

/** Du plus récent au plus ancien. */
export const NOUVEAUTES: Nouveaute[] = [
  // 7 décembre 2026
  {
    date: "2026-12-07",
    category: "Site",
    title: "Un site qui répond à vos questions",
    text: "Comment ça marche, connecteurs, sécurité et données, observatoire de la fraude, offre partenaires : chaque page dit ce qui existe et ce qui est en construction.",
  },
  {
    date: "2026-12-07",
    category: "Site",
    title: "Essayez sans créer de compte",
    text: "Collez un IBAN, une adresse mail, un numéro ou un site sur l'accueil : vous obtenez un verdict et ses raisons. Rien n'est enregistré.",
  },
  {
    date: "2026-12-07",
    category: "Vérification",
    title: "Le SIREN vérifié en direct",
    text: "À l'inscription, le SIREN est contrôlé au registre national (Sirene de l'INSEE). Une entreprise fermée ne peut pas créer d'espace.",
  },
  {
    date: "2026-12-07",
    category: "Vérification",
    title: "Inscription en six étapes",
    text: "On vérifie l'entreprise, le droit de la personne à l'inscrire, son adresse professionnelle, son identité, son lien avec l'entreprise et son téléphone.",
  },
  {
    date: "2026-12-07",
    category: "Vérification",
    title: "Le dirigeant confirme la délégation",
    text: "Vous inscrivez l'entreprise pour votre dirigeant ? Il reçoit un lien valable 7 jours pour confirmer ou refuser. Un refus est tracé et signalé.",
  },
  {
    date: "2026-12-07",
    category: "Vérification",
    title: "Le titulaire de l'IBAN comparé à l'entreprise",
    text: "Le nom du titulaire d'un IBAN est comparé à la raison sociale, sans tenir compte des accents ni de la forme juridique. Un autre titulaire est refusé.",
  },
  {
    date: "2026-12-07",
    category: "Sécurité des comptes",
    title: "Double authentification",
    text: "Activez un code d'application d'authentification. Il est demandé à chaque connexion, et obligatoire pour les actions bancaires des rôles qui paient.",
  },
  {
    date: "2026-12-07",
    category: "Sécurité des comptes",
    title: "Vos appareils sous contrôle",
    text: "Un mail vous prévient à chaque connexion depuis un nouvel appareil. Vous pouvez en déconnecter un, ou tous d'un coup.",
  },
  {
    date: "2026-12-07",
    category: "Sécurité des comptes",
    title: "Le téléphone de confiance par QR code",
    text: "Associez votre téléphone en scannant un code affiché à l'écran, sans SMS. C'est lui qui valide ensuite les actions sensibles.",
  },
  {
    date: "2026-12-07",
    category: "Sécurité des comptes",
    title: "Moins de prise pour les robots",
    text: "Contrôle anti-robot et limites de tentatives sur la connexion, l'inscription et les recherches publiques.",
  },
  {
    date: "2026-12-07",
    category: "Sécurité des comptes",
    title: "Démonstration et service réel séparés",
    text: "Le service réel ne contient aucune donnée fictive et refuse les adresses de test. La démonstration est signalée par un bandeau.",
  },

  // 6 décembre 2026
  {
    date: "2026-12-06",
    category: "Protection",
    title: "Un dossier de preuves par alerte",
    text: "Pour la banque, la police ou l'assureur : un dossier en PDF, CSV ou JSON, avec une empreinte qui prouve qu'il n'a pas été modifié.",
  },
  {
    date: "2026-12-06",
    category: "Protection",
    title: "« J'ai payé un fraudeur » toujours à portée",
    text: "Le parcours d'urgence est dans la barre de navigation : les bons gestes dans l'ordre, en commençant par le rappel des fonds.",
  },
  {
    date: "2026-12-06",
    category: "Protection",
    title: "Les guides « Que faire si… ? »",
    text: "Faux RIB, fraude au président, faux lien, usurpation : un guide public par situation, ouvert depuis l'alerte qui le concerne.",
  },
  {
    date: "2026-12-06",
    category: "Protection",
    title: "Des alertes en mots simples",
    text: "Chaque alerte donne un verdict clair et ses trois raisons principales. Le score détaillé reste disponible pour qui veut le voir.",
  },
  {
    date: "2026-12-06",
    category: "Protection",
    title: "L'assistant",
    text: "Il vérifie un IBAN, un mail ou un numéro, explique une arnaque et vous ouvre la bonne page. Il explique, il ne décide pas.",
  },
  {
    date: "2026-12-06",
    category: "Protection",
    title: "Des réglages qui apprennent de vos décisions",
    text: "Sur demande, Sentinelle étudie vos alertes passées et propose d'ajuster ses règles. Une personne accepte ou refuse chaque proposition.",
  },
  {
    date: "2026-12-06",
    category: "Vérification",
    title: "Confirmer sans compte",
    text: "Votre fournisseur n'est pas inscrit ? Il peut confirmer ou démentir une demande depuis un simple lien reçu par mail ou SMS.",
  },
  {
    date: "2026-12-06",
    category: "Vérification",
    title: "Vos fournisseurs importés depuis la comptabilité",
    text: "Importez votre fichier des écritures comptables (FEC) : vos fournisseurs et vos habitudes de paiement sont connus dès le premier jour.",
  },
  {
    date: "2026-12-06",
    category: "Site",
    title: "La lettre « Le mois de la fraude »",
    text: "Une lettre mensuelle sur les arnaques du moment, avec un lien de désabonnement dans chaque envoi.",
  },

  // 5 décembre 2026
  {
    date: "2026-12-05",
    category: "Protection",
    title: "L'analyse avant chaque virement",
    text: "Sentinelle juge une situation entière (mail, IBAN, habitudes, réseau) et vous alerte avant de payer. Il ne bloque jamais un paiement.",
  },
  {
    date: "2026-12-05",
    category: "Protection",
    title: "Base de menaces et domaines sosies",
    text: "Cherchez si un IBAN, un mail ou un site a déjà été signalé, et soyez prévenu quand un domaine imite le vôtre.",
  },
  {
    date: "2026-12-05",
    category: "Protection",
    title: "Des formations tirées de vos vraies alertes",
    text: "Le cas de la semaine, des quiz courts et un suivi d'équipe, sans classement des erreurs.",
  },
  {
    date: "2026-12-05",
    category: "Protection",
    title: "Les factures reçues contrôlées",
    text: "L'IBAN d'une facture est comparé à celui que le fournisseur a certifié, avant le paiement.",
  },
  {
    date: "2026-12-05",
    category: "Protection",
    title: "Les bonnes personnes alertées",
    text: "Choisissez qui reçoit chaque type d'alerte. Une personne absente est remplacée par son responsable.",
  },
  {
    date: "2026-12-05",
    category: "Protection",
    title: "Un niveau de vigilance à votre mesure",
    text: "Détendu, équilibré ou strict : vous réglez le seuil d'alerte de votre entreprise, avec des exemples concrets pour chaque niveau.",
  },
  {
    date: "2026-12-05",
    category: "Protection",
    title: "Sentinelle sur votre téléphone",
    text: "L'application s'installe sur l'écran d'accueil, avec un écran « Vérifier » pensé pour le téléphone.",
  },
  {
    date: "2026-12-05",
    category: "Vérification",
    title: "Les RIB certifiés diffusés à vos clients",
    text: "Vous changez de banque ? Publiez votre nouveau RIB certifié : vos clients reliés sont invités à mettre leur fiche à jour.",
  },
  {
    date: "2026-12-05",
    category: "Vérification",
    title: "Le badge « Entreprise vérifiée »",
    text: "Posez-le sur votre site. Copié sur un autre site, il s'affiche en rouge : « Badge non valide sur ce site ».",
  },
  {
    date: "2026-12-05",
    category: "Vérification",
    title: "L'annuaire des entreprises",
    text: "Retrouvez une entreprise par nom, SIREN ou domaine certifié, avec son niveau de vérification.",
  },
  {
    date: "2026-12-05",
    category: "Vérification",
    title: "Les registres publics à chaque saisie",
    text: "Entreprise et adresse complétées pour vous, TVA vérifiée au registre européen, annonces légales et âge du domaine du tiers affichés.",
  },
  {
    date: "2026-12-05",
    category: "Vérification",
    title: "Le dirigeant comparé au registre",
    text: "Le nom du dirigeant déclaré est comparé en direct au Registre national des entreprises. Seul le résultat est gardé.",
  },
  {
    date: "2026-12-05",
    category: "Sécurité des comptes",
    title: "Connexion par code sur l'adresse pro",
    text: "Un code à 6 chiffres arrive sur votre adresse professionnelle. Les messageries grand public sont refusées.",
  },
  {
    date: "2026-12-05",
    category: "Sécurité des comptes",
    title: "Les actions sensibles validées sur le téléphone",
    text: "Publier un RIB, déclarer un IBAN ou créer une clé d'API : vous recopiez sur votre téléphone le code à 2 chiffres affiché à l'écran.",
  },
  {
    date: "2026-12-05",
    category: "Partenaires",
    title: "L'espace des cabinets, assureurs et banques",
    text: "Une fois son habilitation vérifiée, le partenaire équipe ses clients par leur SIREN. Il ne voit que des indicateurs, jamais les mails, IBAN ni montants.",
  },
  {
    date: "2026-12-05",
    category: "Partenaires",
    title: "L'API publique pour vos outils",
    text: "Votre logiciel vérifie un IBAN ou un mail avant de l'enregistrer, et envoie ses événements à analyser.",
  },
];

/** Ce qui est écrit dans le code mais pas encore branché sur un prestataire ou un éditeur (voir docs/SECURITE-COMPTES.md). */
export const EN_CONSTRUCTION: { title: string; text: string }[] = [
  {
    title: "Vérification d'identité à distance",
    text: "Pièce d'identité et selfie, par un prestataire certifié par l'ANSSI. En attendant, votre cabinet ou votre banque peut attester votre identité.",
  },
  {
    title: "Code par courrier au siège",
    text: "Une lettre envoyée à l'adresse du registre, pour prouver le lien avec l'entreprise quand le dirigeant n'est pas joignable.",
  },
  {
    title: "Titulaire de l'IBAN lu à la banque",
    text: "Une connexion bancaire agréée (DSP2) lira le nom du titulaire directement. La comparaison avec la raison sociale, elle, fonctionne déjà.",
  },
  {
    title: "Connecteurs facturation électronique, RH et CRM",
    text: "La traduction vers Sentinelle est écrite et reçoit déjà des événements par webhook. Le branchement sur chaque éditeur reste à faire.",
  },
];
