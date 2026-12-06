/**
 * SCÉNARIO DE LA VISITE : Nova Services (8 personnes, Lyon), de l'inscription au réseau.
 * - "card" : carton titre.
 * - "screen" : vraie capture (captures/<img>.jpg) ; chaque étape = un clic (focus, zoom, légende).
 *   focus : repère capturé dans data.json (video/visite/capture.ts). dive : on entre dans l'écran (coulisses).
 * - "backstage" : ce qui se passe derrière (API publiques, algorithmes, agent, réseau), animé clic par clic.
 */
window.ACTS = ["S'inscrire", "Se mettre en place", "Au quotidien", "Ensemble", "Les autres cas", "Les partenaires"];

window.SCENES = [
  {
    type: "card", act: 0,
    kicker: "Visite guidée",
    title: "Une journée avec Sentinelle",
    sub: "De l'inscription à la fraude évitée, en passant par les coulisses.",
    persona: [["Nova Services", "8 personnes, Lyon"], ["Julien Moreau", "gérant, signe les virements"], ["Sophie Bernard", "comptable"]],
  },

  // ───────────── Acte 1 : s'inscrire ─────────────
  { type: "card", act: 0, kicker: "Acte 1", title: "S'inscrire", sub: "La banque de Nova a déjà vérifié l'entreprise. Sentinelle part de là." },
  {
    type: "screen", act: 0, img: "banque-portefeuille",
    steps: [
      { kicker: "Espace partenaire · Banque Pro", title: "La banque équipe ses clients pros", text: "Conseillère chez Banque Pro, Claire suit ses entreprises clientes. Elle ne voit que leur niveau de protection, jamais leurs mails ni leurs montants.", focus: "list", zoom: 1.3 },
      { kicker: "Espace partenaire · Banque Pro", title: "Certifier à l'ouverture du compte", text: "À l'ouverture du compte, la banque a déjà vérifié le SIREN, le dirigeant et l'IBAN. Elle l'atteste : Nova démarrera au <b>Niveau 3</b>.", focus: "siren", zoom: 1.7, click: true },
    ],
  },
  {
    type: "screen", act: 0, img: "signup-type",
    steps: [{ kicker: "Inscription", title: "Julien déclare son entreprise", text: "Une entreprise, un cabinet, un assureur ou une banque : chacun a son parcours. Pour une TPE, c'est gratuit.", focus: "company", zoom: 1.5, click: true }],
  },
  {
    type: "screen", act: 0, img: "signup-siren",
    steps: [
      { kicker: "Inscription · étape 1 sur 3", title: "Le SIREN suffit", text: "Julien tape le nom ou le SIREN. L'entreprise est retrouvée au registre : raison sociale, adresse, activité.", focus: "found", zoom: 1.6, tone: "green" },
      { kicker: "Dans les coulisses", title: "Que s'est-il passé en une seconde ?", text: "Entrons dans l'écran.", focus: "found", zoom: 1.6, dive: true },
    ],
  },
  {
    type: "backstage", act: 0, id: "registres",
    steps: [
      { kicker: "Coulisses · API publiques", title: "Quatre registres officiels interrogés", text: "Le serveur de Sentinelle interroge les services publics, jamais le navigateur : ni clé exposée, ni donnée personnelle envoyée." },
      { kicker: "Coulisses · API publiques", title: "Les réponses reviennent", text: "Identité, TVA, adresse normalisée, annonces légales. Si un service est saturé, Sentinelle l'affiche « indisponible » : rien n'est inventé." },
      { kicker: "Coulisses · API publiques", title: "Rien de superflu n'est gardé", text: "Aucun dirigeant n'est stocké : il est comparé en direct au Registre national des entreprises au moment de la certification." },
    ],
  },
  {
    type: "screen", act: 0, img: "signup-vous",
    steps: [{ kicker: "Inscription · étape 2 sur 3", title: "Une adresse professionnelle", text: "Les messageries grand public sont refusées : l'adresse prouve qu'on appartient à l'entreprise. Une faute de frappe dans le domaine est signalée.", focus: "email", zoom: 1.8 }],
  },
  {
    type: "screen", act: 0, img: "certification",
    steps: [
      { kicker: "Mon entreprise · Certification", title: "Quatre niveaux de confiance", text: "Chaque preuve rend Nova un peu plus vérifiable par ses partenaires. L'attestation de la banque a déjà fait le gros du travail.", focus: "domain", zoom: 1.25 },
      { kicker: "Mon entreprise · Certification", title: "Prouver son domaine", text: "Un enregistrement à ajouter chez l'hébergeur du domaine : Sentinelle sait alors quels mails viennent vraiment de Nova.", focus: "domain", zoom: 1.7, dive: true },
    ],
  },
  {
    type: "backstage", act: 0, id: "certification",
    steps: [
      { kicker: "Coulisses · certification", title: "Trois preuves indépendantes", text: "Le domaine par le DNS, l'IBAN par la banque, le dirigeant par le registre national. Chacune est vérifiée à la source." },
      { kicker: "Coulisses · certification", title: "Niveau 4 : identité certifiée", text: "Nova a maintenant une page officielle. Ses partenaires peuvent vérifier un mail ou un IBAN avant de payer." },
    ],
  },

  // ───────────── Acte 2 : se mettre en place ─────────────
  { type: "card", act: 1, kicker: "Acte 2", title: "Se mettre en place", sub: "Dix minutes, sans informaticien." },
  {
    type: "screen", act: 1, img: "connecteurs",
    steps: [{ kicker: "Réglages · Connecteurs", title: "Brancher la messagerie et la banque", text: "Sentinelle lit les mails entrants et les virements en lecture seule. Il alerte, il ne bloque jamais.", focus: "mail", zoom: 1.5, click: true }],
  },
  {
    type: "screen", act: 1, img: "import",
    steps: [{ kicker: "Réglages · Import", title: "Un fichier, et il connaît vos fournisseurs", text: "Le FEC de la comptabilité suffit : fournisseurs, IBAN habituels, montants. Ceux qui ne sont pas certifiés sont proposés à l'invitation.", focus: "drop", zoom: 1.6, click: true }],
  },
  {
    type: "screen", act: 1, img: "accueil",
    steps: [
      { kicker: "Accueil", title: "Une phrase d'état, une action", text: "Mode petite entreprise automatique : l'essentiel d'abord, le reste replié.", focus: "status", zoom: 1.35 },
      { kicker: "Accueil", title: "Trois choses à faire, dans l'ordre", text: "Inviter ses fournisseurs, finir la certification, traiter les alertes. Le niveau de protection est dit en mots.", focus: "todo", zoom: 1.5 },
    ],
  },
  {
    type: "screen", act: 1, img: "badge",
    steps: [{ kicker: "Mon entreprise · Badge", title: "Le badge « Entreprise vérifiée »", text: "Deux lignes à coller sur son site. Le badge interroge Sentinelle à chaque affichage.", focus: "code", zoom: 1.6 }],
  },
  {
    type: "screen", act: 1, img: "site-officiel",
    steps: [{ kicker: "Site de Transports Rapides du Rhône", title: "Sur le vrai site : vert", text: "Le domaine qui affiche le badge est bien celui qui a été certifié.", focus: "badge", zoom: 2.2, tone: "green" }],
  },
  {
    type: "screen", act: 1, img: "site-copie",
    steps: [{ kicker: "Site copié par un fraudeur", title: "Sur une copie : rouge", text: "Le fraudeur a copié le site et le badge. Le badge, lui, sait qu'il n'est pas chez lui.", focus: "badge", zoom: 2.2, tone: "red" }],
  },

  // ───────────── Acte 3 : au quotidien ─────────────
  { type: "card", act: 2, kicker: "Acte 3", title: "Au quotidien, dans le mail", sub: "Sentinelle travaille dans les outils de Nova : la messagerie, la banque." },
  {
    type: "screen", act: 2, img: "mail-certifie",
    steps: [{ kicker: "Messagerie de Nova", title: "D'abord, rassurer", text: "Un mail de CloudNet, fournisseur certifié : bandeau vert, rien à faire. La plupart des jours ressemblent à ça.", focus: "banner", zoom: 1.9, tone: "green" }],
  },
  {
    type: "screen", act: 2, img: "mail-faux-rib",
    steps: [
      { kicker: "Messagerie de Nova · 9 h 12", title: "« Changement de coordonnées bancaires »", text: "Un mail de « Transports Rapides du Rhône » demande de payer 18 400 € sur un nouvel IBAN.", focus: "banner", zoom: 1.3, tone: "red" },
      { kicker: "Messagerie de Nova · 9 h 12", title: "Le verdict, dans le mail", text: "Avant même que Julien ne réfléchisse : « Ne payez pas ». Comment Sentinelle le sait-il ?", focus: "side", zoom: 1.8, tone: "red", dive: true },
    ],
  },
  {
    type: "backstage", act: 2, id: "analyse",
    steps: [
      { kicker: "Coulisses · l'analyse", title: "Le mail devient un événement", text: "La messagerie connectée publie « mail reçu » sur le bus d'événements. Aucun module n'en appelle un autre directement." },
      { kicker: "Coulisses · les algorithmes observent", title: "Huit vérifications en parallèle", text: "Domaine sosie, âge du domaine (RDAP), authentification, IBAN, habitudes de paiement, réseau Sentinelle : chaque outil rend un constat." },
      { kicker: "Coulisses · les règles jugent", title: "Un score fixe et explicable", text: "Les règles additionnent les poids. Au-dessus du seuil choisi par Nova (Équilibré : 40), une alerte est créée." },
      { kicker: "Coulisses · l'agent explique", title: "L'agent écrit en français", text: "Le modèle de langage reformule le constat et l'action à faire. Il ne peut ni baisser le score, ni décider seul." },
      { kicker: "Coulisses · l'alerte part", title: "Aux bonnes personnes", text: "Catégorie « faux RIB » : Julien et Sophie sont prévenus. Une personne absente est remplacée par son responsable." },
    ],
  },
  {
    type: "screen", act: 2, img: "alerte",
    steps: [
      { kicker: "Console · À traiter", title: "Un verdict en mots", text: "Pas de score à interpréter : ce qu'il faut faire, et les trois raisons principales.", focus: "verdict", zoom: 1.7, tone: "red" },
      { kicker: "Console · À traiter", title: "Demander au vrai partenaire", text: "TRR est membre du réseau. La question part vers sa page certifiée, jamais vers l'expéditeur du mail.", focus: "ask", zoom: 1.9, click: true, dive: true },
    ],
  },

  // ───────────── Acte 4 : ensemble ─────────────
  {
    type: "backstage", act: 3, id: "reseau",
    steps: [
      { kicker: "Le réseau · double vérification", title: "Nova demande à TRR", text: "Élodie Faure, chez TRR, reçoit la question sur son espace : « Avez-vous changé d'IBAN ? »" },
      { kicker: "Le réseau · double vérification", title: "« Ce n'est pas nous »", text: "Une réponse, un clic. La fraude est confirmée par la seule entreprise qui peut le savoir." },
      { kicker: "Le réseau · chacun protège les autres", title: "Toute la chaîne est prévenue", text: "TRR reçoit une alerte d'usurpation. L'IBAN et le domaine entrent dans la base de menaces : les autres clients de TRR sont protégés avant même de recevoir le mail." },
    ],
  },
  {
    type: "screen", act: 3, img: "trr-reseau",
    steps: [{ kicker: "Console de TRR", title: "Côté TRR : « on se fait passer pour vous »", text: "Élodie voit l'usurpation, peut prévenir tous ses clients reliés et publier un changement de RIB certifié le jour où ce sera vrai.", focus: "notif", zoom: 1.6 }],
  },
  {
    type: "screen", act: 3, img: "menaces",
    steps: [{ kicker: "Protection · Base de menaces", title: "La base de menaces du réseau", text: "Signalé par un membre, confirmé par deux ou par une source officielle. Jamais de liste publique, jamais l'identité de qui a signalé, toujours contestable.", focus: "list", zoom: 1.5 }],
  },

  // ───────────── Acte 5 : les autres cas ─────────────
  { type: "card", act: 4, kicker: "Acte 5", title: "Les autres cas", sub: "Fraude au président, virement, et quand le mal est fait." },
  {
    type: "screen", act: 4, img: "banque-virement",
    steps: [{ kicker: "Banque Pro · espace entreprise", title: "Au moment du virement", text: "L'extension Sentinelle s'affiche sur la page de la banque : IBAN jamais vérifié, ajouté hier à partir d'un mail suspect.", focus: "card", zoom: 1.6, tone: "red" }],
  },
  {
    type: "screen", act: 4, img: "president",
    steps: [{ kicker: "Console · À traiter", title: "Fraude au président", text: "« Camille Laurent » demande 48 500 € en urgence. Sentinelle sait que Camille est en congés et que le domaine imite celui de Nova : l'alerte part avant le virement.", focus: "verdict", zoom: 1.7, tone: "red" }],
  },
  {
    type: "screen", act: 4, img: "urgence",
    steps: [{ kicker: "J'ai payé un fraudeur", title: "Quand le mal est fait", text: "Chaque heure compte pour rappeler les fonds. La procédure guide Julien et prépare le dossier de preuves pour la banque et la police.", focus: "timer", zoom: 1.6 }],
  },
  {
    type: "screen", act: 4, img: "formation",
    steps: [{ kicker: "Protection · Formations", title: "Apprendre de son propre cas", text: "Le cas de la semaine est tiré de la vraie alerte de Nova : les indices, le bon réflexe, trois questions. Sans culpabiliser.", focus: "case", zoom: 1.5 }],
  },

  // ───────────── Acte 6 : les partenaires ─────────────
  {
    type: "screen", act: 5, img: "cabinet",
    steps: [
      { kicker: "Espace partenaire · Cabinet Fidelis", title: "L'expert-comptable équipe son portefeuille", text: "Il suit le niveau de protection de chaque client, sans jamais voir leurs mails ni leurs montants.", focus: "list", zoom: 1.4 },
      { kicker: "Espace partenaire · Cabinet Fidelis", title: "Et relie ses clients entre eux", text: "Ses clients se paient entre eux : chaque lien certifié est une fraude de moins possible. C'est ainsi que le réseau grandit.", focus: "graph", zoom: 1.7 },
    ],
  },
  {
    type: "card", act: 5, end: true,
    title: "Sachez à qui vous parlez et qui vous payez.",
    sub: "Les outils observent, les règles jugent, l'agent explique. Et chaque membre protège les autres.",
  },
];
