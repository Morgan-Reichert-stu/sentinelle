/**
 * SCÉNARIO DE LA VISITE : Nova Services (8 personnes, Lyon). Cinq preuves, tenues dans le mail :
 * simplicité, fonctionnement, efficacité, communauté, adapté à une petite entreprise.
 * - "card" : carton titre. - "screen" : vraie capture (captures/<img>.jpg), un clic = une étape
 *   (focus, zoom, légende ; toast : notification qui arrive ; dive : on entre dans l'écran).
 * - "backstage" : ce qui se passe derrière, animé clic par clic.
 */
window.ACTS = ["Simple", "Ça marche, dans le mail", "Efficace", "Ensemble", "Adapté aux TPE"];

window.SCENES = [
  {
    type: "card", act: 0, kicker: "Visite guidée",
    title: "9 h 12, un mardi, chez Nova Services",
    sub: "Un faux RIB arrive dans la boîte mail. Voici comment Sentinelle l'arrête, sans rien changer aux habitudes.",
    persona: [["Nova Services", "8 personnes, Lyon"], ["Julien Moreau", "gérant, signe les virements"], ["Sophie Bernard", "comptable"]],
  },

  // ───────────── 1. Simple ─────────────
  { type: "card", act: 0, kicker: "Preuve 1", title: "Simple", sub: "Trois minutes pour s'inscrire. La banque a déjà fait le plus dur." },
  {
    type: "screen", act: 0, img: "banque-portefeuille",
    steps: [{ kicker: "Simple · la banque certifie", title: "Nova est certifiée à l'ouverture du compte", text: "Banque Pro a déjà vérifié le SIREN, le dirigeant et l'IBAN. Elle l'atteste : Nova démarre au <b>Niveau 3</b>, sans paperasse.", focus: "siren", zoom: 1.6, click: true }],
  },
  {
    type: "screen", act: 0, img: "signup-siren",
    steps: [
      { kicker: "Simple · inscription en 3 étapes", title: "Le SIREN suffit", text: "Julien tape le nom ou le SIREN : l'entreprise est retrouvée au registre officiel.", focus: "found", zoom: 1.6, tone: "green" },
      { kicker: "Dans les coulisses", title: "Quatre registres publics en une seconde", text: "Entrons dans l'écran.", focus: "found", zoom: 1.6, dive: true },
    ],
  },
  {
    type: "backstage", act: 0, id: "registres",
    steps: [
      { kicker: "Coulisses · API publiques", title: "Le serveur interroge l'État", text: "Sirene, TVA européenne, Base Adresse Nationale, annonces légales : sans clé, sans donnée personnelle envoyée." },
      { kicker: "Coulisses · API publiques", title: "Les réponses reviennent", text: "Si un service est saturé, Sentinelle l'affiche « indisponible » : rien n'est inventé." },
      { kicker: "Coulisses · API publiques", title: "Rien de superflu n'est gardé", text: "Aucun dirigeant stocké : il est comparé en direct au Registre national des entreprises." },
    ],
  },
  {
    type: "screen", act: 0, img: "connecteurs",
    steps: [{ kicker: "Simple · 10 minutes", title: "On branche la messagerie, c'est tout", text: "Lecture seule. Sentinelle alerte, il ne bloque jamais : zéro friction pour l'équipe.", focus: "mail", zoom: 1.5, click: true }],
  },

  // ───────────── 2. Ça marche, dans le mail ─────────────
  { type: "card", act: 1, kicker: "Preuve 2", title: "Ça marche, là où on travaille", sub: "Pas une nouvelle appli à surveiller : Sentinelle s'affiche dans la messagerie." },
  {
    type: "screen", act: 1, img: "mail-certifie",
    steps: [{ kicker: "Messagerie de Nova · 8 h 40", title: "D'abord, rassurer", text: "Une facture de CloudNet, fournisseur certifié : bandeau vert, rien à faire. La plupart des mails ressemblent à ça.", focus: "banner", zoom: 1.8, tone: "green" }],
  },
  {
    type: "screen", act: 1, img: "mail-sans",
    steps: [
      { kicker: "Messagerie de Nova · 9 h 12 · sans Sentinelle", title: "Un mail tout à fait crédible", toast: { from: "Élodie Faure (TRR)", subject: "Changement de coordonnées bancaires — URGENT" }, text: "Le transporteur habituel annonce un nouvel IBAN et presse de payer 18 400 €. Rien ne cloche à première vue.", focus: "body", zoom: 1.25 },
      { kicker: "Sans Sentinelle", title: "C'est ainsi que les TPE perdent de l'argent", text: "Un « s » manquant dans l'adresse, un IBAN lituanien, un domaine créé il y a 6 jours. Personne n'a le temps de tout vérifier." },
    ],
  },
  {
    type: "screen", act: 1, img: "mail-faux-rib",
    steps: [
      { kicker: "La boîte de réception · avec Sentinelle", title: "Chaque mail porte son verdict", text: "« Vérifié », « Risque élevé », « Critique » : d'un coup d'œil, Julien sait où regarder. Rien à installer, rien à apprendre.", box: { x: 12, y: 268, w: 362, h: 600 }, zoom: 1.5 },
      { kicker: "Le même mail · avec Sentinelle", title: "Le bandeau, en tête du mail", text: "Avant même de lire : « ce message présente des signes de fraude ».", focus: "banner", zoom: 1.5, tone: "red" },
      { kicker: "Le même mail · avec Sentinelle", title: "Le verdict, à côté du mail", text: "« Ne payez pas », les trois raisons, et le bon réflexe : appeler Élodie au numéro déjà connu.", focus: "side", zoom: 1.5, tone: "red" },
      { kicker: "Le même mail · un doute ?", title: "Un geste : « Transférer à Sentinelle »", text: "Pour un mail venu d'ailleurs, un transfert suffit : verdict en moins d'une minute. Mais comment le sait-il ?", box: { x: 726, y: 850, w: 220, h: 48 }, zoom: 2, click: true, dive: true },
    ],
  },
  {
    type: "backstage", act: 1, id: "analyse",
    steps: [
      { kicker: "Coulisses · fonctionnement", title: "Le mail devient un événement", text: "La messagerie connectée publie « mail reçu ». Aucun module n'en appelle un autre directement." },
      { kicker: "Coulisses · les algorithmes observent", title: "Huit vérifications en parallèle", text: "Domaine sosie, âge du domaine (RDAP), authentification, IBAN, habitudes de paiement, réseau Sentinelle." },
      { kicker: "Coulisses · les règles jugent", title: "Un score fixe et explicable", text: "Les règles additionnent. Au-dessus du seuil choisi par Nova (Équilibré : 40), une alerte part." },
      { kicker: "Coulisses · l'agent explique", title: "L'agent écrit en français", text: "Il reformule le constat et l'action à faire. Il ne peut ni baisser le score, ni décider seul." },
      { kicker: "Coulisses · l'alerte part", title: "Aux bonnes personnes", text: "Catégorie « faux RIB » : Julien et Sophie. Une personne absente est remplacée par son responsable." },
    ],
  },

  // ───────────── 3. Efficace ─────────────
  { type: "card", act: 2, kicker: "Preuve 3", title: "Efficace", sub: "Un verdict en mots, une action en un geste, avant que l'argent ne parte." },
  {
    type: "screen", act: 2, img: "alerte",
    steps: [
      { kicker: "Console · À traiter", title: "Ce qu'il faut faire, pas un score", text: "Le verdict, les trois raisons principales, le bon numéro de rappel.", focus: "verdict", zoom: 1.4, tone: "red" },
      { kicker: "Console · À traiter", title: "Demander au vrai partenaire", text: "TRR est membre du réseau : la question part vers sa page certifiée, jamais vers l'expéditeur du mail.", focus: "ask", zoom: 1.9, click: true, dive: true },
    ],
  },

  // ───────────── 4. Ensemble ─────────────
  {
    type: "backstage", act: 3, id: "reseau",
    steps: [
      { kicker: "Preuve 4 · ensemble", title: "Nova demande à TRR", text: "Élodie Faure reçoit la question sur son espace : « Avez-vous changé d'IBAN ? »" },
      { kicker: "Preuve 4 · ensemble", title: "« Ce n'est pas nous »", text: "Une réponse, un clic. La fraude est confirmée par la seule entreprise qui peut le savoir." },
      { kicker: "Preuve 4 · chacun protège les autres", title: "Toute la chaîne est prévenue", text: "TRR est alertée de l'usurpation ; l'IBAN et le domaine entrent dans la base de menaces : les autres clients de TRR sont protégés avant même de recevoir le mail." },
    ],
  },
  {
    type: "screen", act: 3, img: "trr-reseau",
    steps: [{ kicker: "Console de TRR", title: "« On se fait passer pour vous »", text: "Élodie peut prévenir tous ses clients reliés et publier un changement de RIB certifié le jour où ce sera vrai.", focus: "notif", zoom: 1.6 }],
  },
  {
    type: "screen", act: 3, img: "menaces",
    steps: [{ kicker: "Protection · Base de menaces", title: "La mémoire du réseau", text: "Signalé par un membre, confirmé par deux. Jamais de liste publique, jamais qui a signalé, toujours contestable.", focus: "list", zoom: 1.5 }],
  },
  {
    type: "screen", act: 3, img: "cabinet",
    steps: [{ kicker: "Espace partenaire · Cabinet Fidelis", title: "L'expert-comptable relie ses clients", text: "Ses clients se paient entre eux : chaque lien certifié est une fraude de moins possible. Il ne voit jamais leurs mails ni leurs montants.", focus: "graph", zoom: 1.5 }],
  },

  // ───────────── 5. Adapté aux TPE ─────────────
  { type: "card", act: 4, kicker: "Preuve 5", title: "Adapté à une petite entreprise", sub: "Pas d'équipe sécurité chez Nova. Sentinelle parle simplement, guide, et apprend de ses décisions." },
  {
    type: "screen", act: 4, img: "accueil",
    steps: [{ kicker: "Accueil · mode petite entreprise", title: "Une phrase, trois choses à faire", text: "Moins de dix personnes : l'essentiel d'abord, le reste replié. La protection est dite en mots.", focus: "status", zoom: 1.3 }],
  },
  {
    type: "screen", act: 4, img: "assistant",
    steps: [{ kicker: "L'assistant, partout dans l'app", title: "On lui parle comme à un collègue", text: "« Qu'est-ce qui m'attend ? », un IBAN collé : il vérifie, explique, et ouvre la bonne page. Il conseille, Julien décide.", focus: "panel", zoom: 1.5, click: true }],
  },
  {
    type: "screen", act: 4, img: "entrainement",
    steps: [{ kicker: "Réglages · Règles", title: "L'agent apprend des décisions de Nova", text: "À la demande, il relit les fraudes confirmées et les fausses alertes, puis propose des réglages chiffrés. Rien ne change sans un clic.", focus: "section", zoom: 1.3 }],
  },
  {
    type: "screen", act: 4, img: "urgence",
    steps: [{ kicker: "J'ai payé un fraudeur", title: "Et si le mal est fait", text: "Chaque heure compte pour rappeler les fonds : la procédure guide pas à pas et prépare le dossier de preuves.", focus: "timer", zoom: 1.5 }],
  },
  {
    type: "card", act: 4, end: true,
    title: "Sachez à qui vous parlez et qui vous payez.",
    sub: "Simple, dans le mail, efficace, collectif, fait pour les TPE.",
  },
];
