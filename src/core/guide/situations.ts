/**
 * Domaines d'exemple : extension réservée « .example » (RFC 2606), qui n'appartient à personne : on ne désigne jamais un vrai site comme frauduleux.
 * GUIDE PUBLIC « QUE FAIRE SI… ? » — contenu des fiches.
 *
 * Module en TypeScript simple (ni `server-only`, ni React) : importable par les pages
 * publiques, les composants client et le moteur d'alertes.
 * Ton : un dirigeant de TPE qui lit sur son téléphone. Phrases courtes, pas de jargon ;
 * un mot technique inévitable est expliqué en 5 mots.
 * Exemples : pédagogiques et clairement génériques (fournisseur.example / faux fournisseurs.example,
 * votre-entreprise.example / faux votre-entrepise.example). Aucun nom de personne ni d'entreprise,
 * aucun montant précis, aucune donnée de la démo : ces fiches sont publiques.
 * Liens officiels : uniquement cybermalveillance.gouv.fr et service-public.fr.
 */

/** Nom d'icône lucide-react (rendu par `GuideIcon`, src/components/guide/learn-more-link.tsx). */
export type GuideIconName =
  | "Landmark"
  | "Crown"
  | "Fish"
  | "FileWarning"
  | "PhoneCall"
  | "Globe"
  | "Smartphone"
  | "MousePointerClick"
  | "UserX"
  | "Siren";

export type GuideTone = "red" | "amber" | "orange" | "violet" | "blue" | "teal" | "rose" | "slate";

/** Morceau de texte d'un exemple : texte simple, ou passage suspect relié à l'indice n° `flag`. */
export type Seg = string | { t: string; flag: number };

export type GuideExample = {
  kind: "email" | "sms" | "call" | "website";
  /** Expéditeur (mail), numéro (SMS / appel) ou adresse du site */
  from: Seg[];
  /** Nom affiché de l'expéditeur */
  fromName?: string;
  subject?: Seg[];
  /** Paragraphes du message */
  body: Seg[][];
  /** Bouton ou lien du message */
  button?: Seg[];
  attachment?: Seg[];
  /** Les indices, numérotés dans l'ordre des passages surlignés */
  flags: { n: number; title: string; detail: string }[];
};

/** Illustration avant / après : le vrai à gauche, le faux à droite. */
export type GuideCompare = {
  label: string;
  real: Seg[];
  fake: Seg[];
  explain: string;
};

export type GuideStep = { text: string; detail?: string };

export type GuideSituation = {
  slug: string;
  title: string;
  /** Titre court pour les cartes et les liens */
  shortTitle: string;
  emoji: string;
  icon: GuideIconName;
  tone: GuideTone;
  oneLiner: string;
  /** Mots-clés pour la recherche (sans accents de préférence) */
  keywords: string[];
  signs: { emoji: string; text: string }[];
  example: GuideExample;
  compare?: GuideCompare;
  steps: GuideStep[];
  tips: { emoji: string; title: string; text: string }[];
  /** Lien vers un parcours de la console (connexion requise) */
  consoleLink?: { href: string; label: string };
  officialLinks: { href: string; label: string }[];
  alertCategories: string[];
  ruleCodes: string[];
  related: string[];
};

const CYBER = { href: "https://www.cybermalveillance.gouv.fr", label: "Cybermalveillance.gouv.fr : aide aux victimes" } as const;
const SERVICE_PUBLIC = { href: "https://www.service-public.fr", label: "Service-Public.fr : porter plainte" } as const;

export const GUIDE_SITUATIONS: GuideSituation[] = [
  // ---------------------------------------------------------------------------
  {
    slug: "faux-rib",
    title: "Un fournisseur m'annonce un nouveau RIB",
    shortTitle: "Faux changement de RIB",
    emoji: "🏦",
    icon: "Landmark",
    tone: "red",
    oneLiner: "Un « fournisseur » vous demande de payer sur un nouveau compte. Souvent, c'est un escroc.",
    keywords: ["rib", "iban", "coordonnees bancaires", "nouveau compte", "virement", "fournisseur", "banque"],
    signs: [
      { emoji: "🔁", text: "On vous annonce un nouveau RIB par mail" },
      { emoji: "⏰", text: "C'est urgent, à payer aujourd'hui" },
      { emoji: "📧", text: "L'adresse du mail est presque la bonne" },
      { emoji: "🌍", text: "Le compte est dans un autre pays" },
    ],
    example: {
      kind: "email",
      fromName: "Service comptabilité",
      from: ["compta@", { t: "fournisseur.example", flag: 1 }],
      subject: [{ t: "URGENT", flag: 2 }, " : changement de nos coordonnées bancaires"],
      body: [
        ["Bonjour,"],
        ["Suite à un audit, nous avons changé de banque. Merci de régler la prochaine facture sur notre ", { t: "nouveau RIB", flag: 3 }, " ci-joint."],
        [{ t: "Le paiement doit partir aujourd'hui", flag: 2 }, " pour éviter des pénalités."],
        ["IBAN : ", { t: "un compte ouvert dans un autre pays", flag: 4 }],
      ],
      attachment: ["nouveau_RIB.pdf"],
      flags: [
        { n: 1, title: "Il manque un « s »", detail: "Le vrai fournisseur écrit depuis fournisseurs.example. Ici : fournisseur.example." },
        { n: 2, title: "Urgence", detail: "On vous presse pour vous empêcher de vérifier." },
        { n: 3, title: "Nouveau RIB", detail: "Le signe n° 1 de cette arnaque." },
        { n: 4, title: "Compte à l'étranger", detail: "Les deux premières lettres de l'IBAN donnent le pays. Votre fournisseur est en France." },
      ],
    },
    compare: {
      label: "L'adresse de l'expéditeur",
      real: ["compta@fournisseur", { t: "s", flag: 1 }, ".fr"],
      fake: ["compta@fournisseu", { t: "r.", flag: 1 }, "fr"],
      explain: "Une seule lettre en moins. À l'œil, on ne voit rien.",
    },
    steps: [
      { text: "Ne payez pas tout de suite.", detail: "Mettez la facture de côté. Une heure de retard ne coûte rien." },
      { text: "Appelez le fournisseur sur son numéro habituel.", detail: "Celui de vos anciennes factures ou de votre carnet. Jamais celui du mail." },
      { text: "Demandez : « Avez-vous changé de RIB ? »", detail: "Un vrai fournisseur comprend toujours cette question." },
      { text: "Si c'est faux : prévenez votre équipe et signalez le mail.", detail: "Sur Sentinelle, bouton « C'est une fraude »." },
      { text: "Déjà payé ? Appelez votre banque immédiatement.", detail: "Voir la fiche « J'ai déjà payé un fraudeur »." },
    ],
    tips: [
      { emoji: "☎️", title: "Toujours rappeler", text: "Tout changement de RIB se confirme par téléphone." },
      { emoji: "👥", title: "Deux personnes", text: "Un nouveau RIB est validé par deux personnes." },
      { emoji: "📒", title: "Un carnet de numéros", text: "Gardez les numéros de vos fournisseurs à jour." },
    ],
    officialLinks: [CYBER, SERVICE_PUBLIC],
    alertCategories: ["fake_rib"],
    ruleCodes: [
      "message.bank_change_request",
      "network.uncertified_iban",
      "iban.changed_recently",
      "iban.mentioned_unknown",
      "iban.foreign_country",
      "iban.shared_with_other",
      "iban.unverified",
      "iban.invalid",
    ],
    related: ["fausse-facture", "domaine-sosie", "deja-paye"],
  },

  // ---------------------------------------------------------------------------
  {
    slug: "fraude-au-president",
    title: "« Mon dirigeant » me demande un virement urgent et secret",
    shortTitle: "Fraude au président",
    emoji: "👔",
    icon: "Crown",
    tone: "violet",
    oneLiner: "Quelqu'un se fait passer pour votre dirigeant et exige un virement discret.",
    keywords: ["president", "dirigeant", "patron", "directeur", "pdg", "confidentiel", "secret", "virement urgent", "faux dirigeant"],
    signs: [
      { emoji: "🤫", text: "« N'en parlez à personne »" },
      { emoji: "⏰", text: "Il faut payer dans l'heure" },
      { emoji: "✈️", text: "Le dirigeant est en voyage ou injoignable" },
      { emoji: "💶", text: "Un montant inhabituel, un bénéficiaire inconnu" },
    ],
    example: {
      kind: "email",
      fromName: "Le directeur général",
      from: [{ t: "direction.confidentiel@messagerie-perso.example", flag: 1 }],
      subject: ["Opération confidentielle"],
      body: [
        ["Bonjour,"],
        ["Je suis en réunion à l'étranger. Nous rachetons une société, c'est ", { t: "strictement confidentiel", flag: 2 }, "."],
        ["Faites un virement ", { t: "d'un montant inhabituel", flag: 3 }, " ", { t: "avant 16 h", flag: 4 }, ". Je ne suis pas joignable par téléphone."],
        ["Merci de votre discrétion."],
      ],
      flags: [
        { n: 1, title: "Adresse extérieure", detail: "Votre dirigeant écrit avec l'adresse de l'entreprise, pas avec une messagerie personnelle." },
        { n: 2, title: "Le secret", detail: "On vous isole pour que personne ne vérifie." },
        { n: 3, title: "Montant inhabituel", detail: "Bien plus que d'habitude, vers un bénéficiaire inconnu." },
        { n: 4, title: "Urgence + injoignable", detail: "Le duo classique de cette arnaque." },
      ],
    },
    compare: {
      label: "L'adresse du « dirigeant »",
      real: ["direction@", { t: "votre-entreprise.example", flag: 1 }],
      fake: ["direction.confidentiel@", { t: "messagerie-perso.example", flag: 1 }],
      explain: "Le nom affiché est le bon. L'adresse, non.",
    },
    steps: [
      { text: "Ne faites pas le virement.", detail: "Aucun vrai dirigeant ne vous reprochera d'avoir vérifié." },
      { text: "Appelez votre dirigeant sur son numéro habituel.", detail: "Ou un autre responsable s'il ne répond pas." },
      { text: "Parlez-en à un collègue.", detail: "Le secret est l'arme de l'escroc. Brisez-le." },
      { text: "Si c'est faux : signalez le mail.", detail: "Sur Sentinelle, bouton « C'est une fraude »." },
    ],
    tips: [
      { emoji: "🔐", title: "Une règle écrite", text: "Aucun virement exceptionnel sans deux validations." },
      { emoji: "🗣️", title: "Le droit de vérifier", text: "Dites à l'équipe : vérifier n'est jamais une faute." },
      { emoji: "🗓️", title: "Absences connues", text: "Quand le dirigeant voyage, l'équipe redouble d'attention." },
    ],
    officialLinks: [CYBER, SERVICE_PUBLIC],
    alertCategories: ["ceo_fraud"],
    ruleCodes: ["calendar.claimed_sender_absent", "identity.member_impersonation", "message.authority_claim", "message.confidentiality", "calendar.approver_absent"],
    related: ["faux-rib", "faux-conseiller-bancaire", "deja-paye"],
  },

  // ---------------------------------------------------------------------------
  {
    slug: "hameconnage",
    title: "Un mail me demande de cliquer et de me connecter",
    shortTitle: "Hameçonnage (faux lien)",
    emoji: "🎣",
    icon: "Fish",
    tone: "orange",
    oneLiner: "Un faux mail mène à un faux site qui vole votre mot de passe.",
    keywords: ["hameconnage", "phishing", "lien", "faux site", "mot de passe", "connexion", "identifiants", "cliquer", "colis"],
    signs: [
      { emoji: "🔗", text: "Un bouton « Se connecter » ou « Vérifier »" },
      { emoji: "🚫", text: "Une menace : compte bloqué, colis perdu" },
      { emoji: "🌐", text: "L'adresse du site est étrange" },
      { emoji: "🔑", text: "On vous demande votre mot de passe" },
    ],
    example: {
      kind: "email",
      fromName: "Support Messagerie",
      from: ["securite@", { t: "messagerie-verif.example", flag: 1 }],
      subject: ["Votre boîte mail ", { t: "sera bloquée dans 24 h", flag: 2 }],
      body: [
        ["Bonjour,"],
        ["Une connexion inhabituelle a été détectée. Pour garder l'accès, ", { t: "confirmez votre mot de passe", flag: 3 }, " :"],
      ],
      button: [{ t: "Vérifier mon compte → votre-entrepise-connexion.example", flag: 4 }],
      flags: [
        { n: 1, title: "Expéditeur inconnu", detail: "Ce n'est pas votre service informatique." },
        { n: 2, title: "Menace", detail: "La peur fait cliquer sans réfléchir." },
        { n: 3, title: "Mot de passe demandé", detail: "Aucun service sérieux ne le demande par mail." },
        { n: 4, title: "Faux site", detail: "« entrepise » : il manque un « r », et ce n'est pas votre adresse habituelle." },
      ],
    },
    compare: {
      label: "L'adresse du site",
      real: ["votre-entrep", { t: "r", flag: 4 }, "ise.example"],
      fake: ["votre-entrep", { t: "ise-connexion.example", flag: 4 }],
      explain: "Une lettre manque, la fin change, et le site est faux.",
    },
    steps: [
      { text: "Ne cliquez pas. Ne répondez pas.", detail: "Supprimez le mail ou signalez-le." },
      { text: "Allez sur le site vous-même.", detail: "Tapez l'adresse habituelle, ou passez par vos favoris." },
      { text: "Vous avez cliqué ? Pas de panique.", detail: "Si vous n'avez rien tapé, fermez la page." },
      { text: "Vous avez tapé un mot de passe ? Changez-le tout de suite.", detail: "Voir la fiche « J'ai cliqué / tapé mon mot de passe »." },
    ],
    tips: [
      { emoji: "⭐", title: "Les favoris", text: "Ouvrez vos sites importants depuis vos favoris." },
      { emoji: "📱", title: "Double vérification", text: "Un code sur le téléphone en plus du mot de passe." },
      { emoji: "👀", title: "Lire l'adresse", text: "Avant de taper un mot de passe, lisez l'adresse du site." },
    ],
    officialLinks: [CYBER],
    alertCategories: ["phishing"],
    ruleCodes: ["message.credential_request", "email.auth_failed", "email.reply_to_mismatch", "domain.free_provider", "email.unknown_sender"],
    related: ["j-ai-clique", "domaine-sosie", "faux-conseiller-bancaire"],
  },

  // ---------------------------------------------------------------------------
  {
    slug: "fausse-facture",
    title: "Je reçois une facture qui ne me dit rien",
    shortTitle: "Fausse facture",
    emoji: "🧾",
    icon: "FileWarning",
    tone: "amber",
    oneLiner: "Une facture imite un vrai fournisseur, ou facture un service jamais commandé.",
    keywords: ["facture", "fausse facture", "facture electronique", "relance", "annuaire", "abonnement", "montant", "fournisseur"],
    signs: [
      { emoji: "❓", text: "Un service que personne n'a commandé" },
      { emoji: "📈", text: "Un montant plus élevé que d'habitude" },
      { emoji: "🏦", text: "Un IBAN différent des factures d'avant" },
      { emoji: "📬", text: "Une relance pressante dès le premier envoi" },
    ],
    example: {
      kind: "email",
      fromName: "Votre transporteur",
      from: ["factures@", { t: "fournisseur.example", flag: 1 }],
      subject: ["Facture du mois : ", { t: "relance avant pénalités", flag: 2 }],
      body: [
        ["Bonjour,"],
        ["Veuillez trouver la facture de transport du mois, ", { t: "trois fois plus élevée que d'habitude", flag: 3 }, "."],
        ["Règlement sur ", { t: "l'IBAN indiqué sur la facture", flag: 4 }, ", qui n'est plus celui des factures précédentes."],
      ],
      attachment: ["facture.pdf"],
      flags: [
        { n: 1, title: "Domaine sosie", detail: "Il manque le « s » : le vrai fournisseur écrit depuis fournisseurs.example." },
        { n: 2, title: "Relance immédiate", detail: "Une vraie relance arrive après l'échéance." },
        { n: 3, title: "Montant inhabituel", detail: "Comparez avec les mois précédents." },
        { n: 4, title: "IBAN inconnu", detail: "Ce n'est pas le compte des factures d'avant." },
      ],
    },
    steps: [
      { text: "Comparez avec les factures précédentes.", detail: "Même montant ? Même IBAN ? Même adresse ?" },
      { text: "Demandez qui a commandé.", detail: "Pas de bon de commande ? Méfiance." },
      { text: "Appelez le fournisseur sur son numéro habituel.", detail: "Jamais celui écrit sur la facture douteuse." },
      { text: "Si c'est faux : ne payez pas et signalez.", detail: "Sur Sentinelle, bouton « C'est une fraude »." },
    ],
    tips: [
      { emoji: "📑", title: "Un bon de commande", text: "Pas de commande, pas de paiement." },
      { emoji: "🏦", title: "IBAN de référence", text: "Payez sur l'IBAN déjà connu, pas celui de la facture." },
      { emoji: "✅", title: "Fournisseurs vérifiés", text: "Invitez vos fournisseurs à certifier leur IBAN sur Sentinelle." },
    ],
    officialLinks: [CYBER, SERVICE_PUBLIC],
    alertCategories: [],
    ruleCodes: ["amount.above_usual", "amount.above_threshold", "amount.above_approval_limit", "counterparty.new", "counterparty.struck_off", "counterparty.insolvency"],
    related: ["faux-rib", "domaine-sosie", "deja-paye"],
  },

  // ---------------------------------------------------------------------------
  {
    slug: "faux-conseiller-bancaire",
    title: "Ma « banque » m'appelle ou m'envoie un SMS",
    shortTitle: "Faux conseiller bancaire",
    emoji: "📞",
    icon: "PhoneCall",
    tone: "rose",
    oneLiner: "Un faux conseiller vous fait valider une opération « pour la bloquer ».",
    keywords: ["banque", "conseiller", "appel", "telephone", "sms", "code", "validation", "carte", "operation suspecte", "spoofing"],
    signs: [
      { emoji: "📱", text: "Un appel ou SMS sur une « opération suspecte »" },
      { emoji: "🔢", text: "On vous demande un code reçu par SMS" },
      { emoji: "✅", text: "On vous fait valider dans l'appli « pour annuler »" },
      { emoji: "😰", text: "Ton pressant : « vite, sinon tout est perdu »" },
    ],
    example: {
      kind: "sms",
      from: [{ t: "MA-BANQUE", flag: 1 }],
      body: [
        [{ t: "Alerte : un virement important est en cours", flag: 2 }, " depuis votre compte pro."],
        ["Si ce n'est pas vous, un conseiller va vous appeler. ", { t: "Communiquez-lui le code reçu", flag: 3 }, " pour l'annuler."],
      ],
      flags: [
        { n: 1, title: "Nom affiché truqué", detail: "Le nom et le numéro peuvent être imités facilement." },
        { n: 2, title: "Fausse alerte", detail: "But : vous faire peur." },
        { n: 3, title: "Le code", detail: "Ce code sert à valider un paiement, jamais à l'annuler." },
      ],
    },
    steps: [
      { text: "Raccrochez.", detail: "Même si le numéro affiché semble être celui de la banque." },
      { text: "Ne donnez aucun code, ne validez rien.", detail: "Votre banque ne vous le demandera jamais." },
      { text: "Rappelez votre banque vous-même.", detail: "Numéro au dos de la carte ou dans votre appli." },
      { text: "Code déjà donné ? Faites bloquer la carte et les accès.", detail: "Puis suivez la fiche « J'ai déjà payé »." },
    ],
    tips: [
      { emoji: "🔢", title: "Le code est secret", text: "Un code reçu par SMS ne se donne à personne." },
      { emoji: "📵", title: "Raccrocher, c'est permis", text: "Vous pouvez toujours rappeler vous-même." },
      { emoji: "👂", title: "Prévenir l'équipe", text: "Ceux qui ont accès au compte connaissent cette arnaque." },
    ],
    officialLinks: [CYBER, SERVICE_PUBLIC],
    alertCategories: [],
    ruleCodes: [],
    related: ["changement-de-sim", "deja-paye", "j-ai-clique"],
  },

  // ---------------------------------------------------------------------------
  {
    slug: "domaine-sosie",
    title: "Un faux site imite le nom de mon entreprise",
    shortTitle: "Domaine sosie",
    emoji: "🪞",
    icon: "Globe",
    tone: "blue",
    oneLiner: "Une adresse presque identique à la vôtre sert à tromper vos clients.",
    keywords: ["domaine", "sosie", "faux site", "adresse", "nom de domaine", "typosquatting", "imitation", "site"],
    signs: [
      { emoji: "🔤", text: "Une lettre en plus, en moins ou inversée" },
      { emoji: "🆕", text: "Le site a été créé il y a quelques jours" },
      { emoji: "📨", text: "Des mails partent à votre nom depuis ce site" },
      { emoji: "📞", text: "Un client vous pose une question bizarre" },
    ],
    example: {
      kind: "website",
      from: ["https://www.", { t: "votre-entrepise.example", flag: 1 }],
      body: [
        ["Votre entreprise : espace client"],
        [{ t: "Site créé il y a 6 jours", flag: 2 }],
        ["Pour régler vos factures, ", { t: "utilisez notre nouveau compte", flag: 3 }, "."],
      ],
      flags: [
        { n: 1, title: "Une lettre manque", detail: "« entrepise » au lieu de « entreprise »." },
        { n: 2, title: "Tout neuf", detail: "Un nom de domaine = l'adresse d'un site. Celui-ci est récent." },
        { n: 3, title: "But : l'argent", detail: "Le faux site détourne les paiements de vos clients." },
      ],
    },
    compare: {
      label: "Votre adresse et sa copie",
      real: ["votre-entrep", { t: "r", flag: 1 }, "ise.example"],
      fake: ["votre-entrep", { t: "i", flag: 1 }, "se.example"],
      explain: "Vos clients ne verront pas la différence.",
    },
    steps: [
      { text: "Prévenez vos clients et fournisseurs.", detail: "« Nos seules adresses se terminent par @votre-entreprise.example. »" },
      { text: "Gardez des preuves.", detail: "Captures d'écran, mails reçus, date." },
      { text: "Signalez le site.", detail: "Sur Cybermalveillance.gouv.fr, et à votre hébergeur." },
      { text: "Faites suspendre le domaine.", detail: "Votre hébergeur ou un avocat peut vous aider." },
    ],
    tips: [
      { emoji: "🛡️", title: "Surveiller", text: "Sentinelle repère les sosies de votre domaine." },
      { emoji: "✅", title: "Badge vérifié", text: "Posez le badge Sentinelle sur votre vrai site." },
      { emoji: "📣", title: "Le dire tôt", text: "Annoncez vos adresses officielles à vos partenaires." },
    ],
    officialLinks: [CYBER],
    alertCategories: ["lookalike"],
    ruleCodes: ["domain.lookalike", "domain.young", "network.uncertified_domain", "domain.unknown_for_counterparty"],
    related: ["entreprise-usurpee", "hameconnage", "faux-rib"],
  },

  // ---------------------------------------------------------------------------
  {
    slug: "changement-de-sim",
    title: "Mon téléphone n'a plus de réseau, d'un coup",
    shortTitle: "Numéro de téléphone détourné",
    emoji: "📵",
    icon: "Smartphone",
    tone: "slate",
    oneLiner: "Un escroc a obtenu une carte SIM avec votre numéro pour recevoir vos codes.",
    keywords: ["sim", "carte sim", "numero", "telephone", "reseau", "sms", "code", "operateur", "sim swap"],
    signs: [
      { emoji: "📶", text: "Plus de réseau, sans raison" },
      { emoji: "✉️", text: "Un SMS de l'opérateur : « SIM activée »" },
      { emoji: "🔑", text: "Des codes de connexion que vous n'avez pas demandés" },
      { emoji: "🏦", text: "Des alertes de la banque juste après" },
    ],
    example: {
      kind: "sms",
      from: ["Votre opérateur"],
      body: [
        [{ t: "Votre nouvelle carte SIM est activée.", flag: 1 }, " L'ancienne ne fonctionne plus."],
        [{ t: "Si vous n'êtes pas à l'origine de cette demande", flag: 2 }, ", contactez-nous."],
      ],
      flags: [
        { n: 1, title: "Vous n'avez rien demandé", detail: "Quelqu'un a commandé une SIM à votre nom." },
        { n: 2, title: "Agissez vite", detail: "Ce SMS est souvent le dernier que vous recevez." },
      ],
    },
    steps: [
      { text: "Appelez votre opérateur depuis un autre téléphone.", detail: "Demandez de bloquer la nouvelle SIM." },
      { text: "Appelez votre banque.", detail: "Faites bloquer les virements et la carte." },
      { text: "Changez vos mots de passe importants.", detail: "Messagerie et banque d'abord." },
      { text: "Portez plainte.", detail: "Gardez le SMS de l'opérateur comme preuve." },
    ],
    tips: [
      { emoji: "🔒", title: "Code chez l'opérateur", text: "Demandez un code secret pour tout changement de SIM." },
      { emoji: "📲", title: "Appli plutôt que SMS", text: "Validez vos paiements dans l'appli de la banque." },
      { emoji: "🤐", title: "Discrétion", text: "Ne publiez pas votre date de naissance ni votre adresse." },
    ],
    officialLinks: [CYBER, SERVICE_PUBLIC],
    alertCategories: [],
    ruleCodes: [],
    related: ["faux-conseiller-bancaire", "j-ai-clique", "deja-paye"],
  },

  // ---------------------------------------------------------------------------
  {
    slug: "j-ai-clique",
    title: "J'ai cliqué, ou j'ai tapé mon mot de passe",
    shortTitle: "J'ai cliqué sur un lien",
    emoji: "🖱️",
    icon: "MousePointerClick",
    tone: "teal",
    oneLiner: "Ça arrive à tout le monde. Agissez vite et calmement.",
    keywords: ["clique", "clic", "lien", "mot de passe", "identifiants", "piratage", "piece jointe", "virus", "compte pirate"],
    signs: [
      { emoji: "🌐", text: "Le site vous a demandé de vous connecter" },
      { emoji: "📎", text: "Vous avez ouvert une pièce jointe étrange" },
      { emoji: "📤", text: "Vos contacts reçoivent des mails bizarres de vous" },
      { emoji: "🔔", text: "Des connexions que vous ne reconnaissez pas" },
    ],
    example: {
      kind: "website",
      from: ["https://", { t: "votre-entrepise-connexion.example", flag: 1 }, "/connexion"],
      body: [
        ["Connexion à votre messagerie"],
        [{ t: "Adresse mail : vous@votre-entreprise.example", flag: 2 }],
        [{ t: "Mot de passe : ••••••••", flag: 2 }],
      ],
      button: ["Se connecter"],
      flags: [
        { n: 1, title: "Faux site", detail: "Ce n'est pas l'adresse habituelle." },
        { n: 2, title: "Ce que l'escroc récupère", detail: "Tout ce qui est tapé ici lui est envoyé." },
      ],
    },
    steps: [
      { text: "Changez le mot de passe tout de suite.", detail: "Depuis le vrai site, tapé vous-même. Partout où il servait." },
      { text: "Activez la double vérification.", detail: "Un code sur le téléphone en plus du mot de passe." },
      { text: "Prévenez votre équipe et votre informaticien.", detail: "Sans honte : plus c'est tôt, mieux c'est." },
      { text: "Pièce jointe ouverte ? Débranchez l'ordinateur du réseau.", detail: "Coupez le wifi ou le câble, puis faites-le vérifier." },
      { text: "Surveillez vos comptes quelques jours.", detail: "Banque, messagerie : toute opération inconnue." },
    ],
    tips: [
      { emoji: "🔐", title: "Un mot de passe par site", text: "Un gestionnaire de mots de passe aide beaucoup." },
      { emoji: "📱", title: "Double vérification partout", text: "Messagerie et banque en priorité." },
      { emoji: "💬", title: "Pas de reproche", text: "Celui qui le dit vite protège toute l'équipe." },
    ],
    officialLinks: [CYBER],
    alertCategories: [],
    ruleCodes: [],
    related: ["hameconnage", "changement-de-sim", "deja-paye"],
  },

  // ---------------------------------------------------------------------------
  {
    slug: "entreprise-usurpee",
    title: "Quelqu'un se fait passer pour mon entreprise",
    shortTitle: "Mon entreprise est usurpée",
    emoji: "🎭",
    icon: "UserX",
    tone: "red",
    oneLiner: "Un escroc écrit à vos clients en votre nom pour encaisser vos factures.",
    keywords: ["usurpation", "usurpe", "mon entreprise", "mon nom", "clients", "faux mails", "imitation", "identite"],
    signs: [
      { emoji: "📞", text: "Un client vous demande : « Vous avez changé de RIB ? »" },
      { emoji: "💸", text: "Un client dit avoir payé, vous n'avez rien reçu" },
      { emoji: "🪞", text: "Un site ou une adresse imite la vôtre" },
      { emoji: "🔔", text: "Sentinelle vous signale une usurpation" },
    ],
    example: {
      kind: "email",
      fromName: "Votre entreprise",
      from: ["contact@", { t: "votre-entrepise.example", flag: 1 }],
      subject: ["Information importante : ", { t: "nos coordonnées bancaires changent", flag: 2 }],
      body: [
        ["Chers clients,"],
        ["À partir d'aujourd'hui, merci de ", { t: "régler toutes vos factures sur notre nouveau compte", flag: 3 }, "."],
      ],
      flags: [
        { n: 1, title: "Votre nom, pas votre adresse", detail: "Votre vrai domaine est votre-entreprise.example. Ici, il manque un « r »." },
        { n: 2, title: "Changement de RIB", detail: "Le but : détourner les paiements de vos clients." },
        { n: 3, title: "Toutes les factures", detail: "L'escroc vise tous vos clients en même temps." },
      ],
    },
    steps: [
      { text: "Prévenez tous vos clients, tout de suite.", detail: "« Notre RIB n'a pas changé. En cas de doute, appelez-nous. »" },
      { text: "Gardez les preuves.", detail: "Mails reçus par vos clients, adresses, dates." },
      { text: "Portez plainte.", detail: "Au commissariat, à la gendarmerie ou en ligne." },
      { text: "Signalez le faux site ou la fausse adresse.", detail: "Sur Cybermalveillance.gouv.fr." },
    ],
    tips: [
      { emoji: "✅", title: "Identité certifiée", text: "Vos clients vérifient votre IBAN sur Sentinelle." },
      { emoji: "📣", title: "Une phrase sur vos factures", text: "« Nous ne changeons jamais de RIB par mail. »" },
      { emoji: "🛡️", title: "Surveiller les sosies", text: "Être prévenu dès qu'un faux domaine apparaît." },
    ],
    officialLinks: [CYBER, SERVICE_PUBLIC],
    alertCategories: ["partner_request"],
    ruleCodes: [],
    related: ["domaine-sosie", "faux-rib", "hameconnage"],
  },

  // ---------------------------------------------------------------------------
  {
    slug: "deja-paye",
    title: "J'ai déjà payé un fraudeur",
    shortTitle: "J'ai déjà payé",
    emoji: "🚨",
    icon: "Siren",
    tone: "red",
    oneLiner: "Chaque heure compte. Appelez votre banque maintenant.",
    keywords: ["deja paye", "paye", "virement", "argent", "perdu", "fraudeur", "rappel des fonds", "recall", "urgence", "plainte", "escroquerie"],
    signs: [
      { emoji: "💸", text: "Le virement est parti vers un compte douteux" },
      { emoji: "📞", text: "Le vrai fournisseur dit n'avoir rien reçu" },
      { emoji: "🔍", text: "Vous découvrez une arnaque après coup" },
    ],
    example: {
      kind: "call",
      from: ["Vous → votre banque"],
      body: [
        ["« J'ai été victime d'une fraude. Je demande le ", { t: "rappel des fonds", flag: 1 }, " du virement du ", { t: "[date]", flag: 2 }, " de ", { t: "[montant]", flag: 2 }, ". »"],
        ["« Pouvez-vous me le ", { t: "confirmer par écrit", flag: 3 }, " ? »"],
      ],
      flags: [
        { n: 1, title: "Le mot magique", detail: "« Rappel des fonds » = demande de récupérer l'argent." },
        { n: 2, title: "Les infos utiles", detail: "Date, montant, IBAN du bénéficiaire." },
        { n: 3, title: "Une trace écrite", detail: "Pour la plainte et l'assureur." },
      ],
    },
    steps: [
      { text: "Appelez votre banque maintenant : « rappel des fonds ».", detail: "Les fraudeurs vident le compte en quelques heures. Numéro au dos de la carte ou dans l'appli." },
      { text: "Mot de passe ou code donné ? Changez-le.", detail: "Messagerie et banque en ligne, puis double vérification." },
      { text: "Portez plainte.", detail: "En ligne (cherchez « plainte en ligne escroquerie » sur Service-Public.fr) ou au commissariat." },
      { text: "Signalez sur Cybermalveillance.gouv.fr.", detail: "Diagnostic, conseils, prestataires près de chez vous." },
      { text: "Prévenez votre assureur et votre expert-comptable.", detail: "Un contrat cyber ou fraude peut couvrir la perte." },
    ],
    tips: [
      { emoji: "☎️", title: "Rappeler avant de payer", text: "Tout nouveau RIB se confirme par téléphone." },
      { emoji: "👥", title: "Deux validations", text: "Pour tout virement inhabituel." },
      { emoji: "📄", title: "Vérifier son contrat", text: "Demandez à votre assureur si la fraude est couverte." },
    ],
    consoleLink: { href: "/urgence", label: "Ouvrir le parcours d'urgence Sentinelle" },
    officialLinks: [SERVICE_PUBLIC, CYBER],
    alertCategories: [],
    ruleCodes: [],
    related: ["faux-rib", "fraude-au-president", "faux-conseiller-bancaire"],
  },
];

const BY_SLUG = new Map(GUIDE_SITUATIONS.map((s) => [s.slug, s]));

export function getSituation(slug: string): GuideSituation | null {
  return BY_SLUG.get(slug) ?? null;
}

/** Fiches proches, dans l'ordre déclaré. */
export function relatedSituations(s: GuideSituation): GuideSituation[] {
  return s.related.map((slug) => BY_SLUG.get(slug)).filter((x): x is GuideSituation => !!x);
}

/** Minuscules sans accents : la recherche tolère « hameconnage » comme « hameçonnage ». */
export function normalizeForSearch(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

/** Texte cherchable d'une fiche (titre, résumé, mots-clés, signes). */
export function searchText(s: GuideSituation): string {
  return normalizeForSearch([s.title, s.shortTitle, s.oneLiner, ...s.keywords, ...s.signs.map((x) => x.text)].join(" "));
}

/** Texte brut d'une suite de segments (pour l'accessibilité et les métadonnées). */
export function segText(segs: Seg[]): string {
  return segs.map((s) => (typeof s === "string" ? s : s.t)).join("");
}

/**
 * Couleurs par ton (classes Tailwind écrites en entier pour qu'elles soient générées).
 * `circle` = pastille de l'icône, `soft` = fond doux, `text` = texte accentué.
 */
export const GUIDE_TONES: Record<GuideTone, { circle: string; soft: string; text: string; ring: string }> = {
  red: { circle: "bg-red-600 text-white", soft: "bg-red-50", text: "text-red-700", ring: "ring-red-200" },
  amber: { circle: "bg-amber-500 text-white", soft: "bg-amber-50", text: "text-amber-800", ring: "ring-amber-200" },
  orange: { circle: "bg-orange-500 text-white", soft: "bg-orange-50", text: "text-orange-800", ring: "ring-orange-200" },
  violet: { circle: "bg-brand-600 text-white", soft: "bg-brand-50", text: "text-brand-700", ring: "ring-brand-200" },
  blue: { circle: "bg-brand-600 text-white", soft: "bg-brand-50", text: "text-brand-700", ring: "ring-brand-200" },
  teal: { circle: "bg-slate-600 text-white", soft: "bg-slate-50", text: "text-slate-800", ring: "ring-slate-200" },
  rose: { circle: "bg-rose-600 text-white", soft: "bg-rose-50", text: "text-rose-700", ring: "ring-rose-200" },
  slate: { circle: "bg-slate-700 text-white", soft: "bg-slate-100", text: "text-slate-800", ring: "ring-slate-200" },
};

/**
 * Fiche du guide la plus adaptée à une alerte, ou null.
 * Ordre : catégorie de l'alerte (colonne `alerts.category`), puis codes des règles
 * déclenchées (le plus parlant d'abord), puis mots du titre.
 */
export function guideSlugForAlert(input: { category?: string | null; ruleCodes?: string[]; title?: string }): string | null {
  const codes = input.ruleCodes ?? [];
  const title = normalizeForSearch(input.title ?? "");
  const has = (...wanted: string[]) => codes.some((c) => wanted.some((w) => c === w || (w.endsWith(".") && c.startsWith(w))));

  // Une facture avec un IBAN suspect reste une « fausse facture » pour le lecteur.
  const isInvoice = /\bfacture/.test(title);

  switch (input.category) {
    case "fake_rib":
      return isInvoice ? "fausse-facture" : "faux-rib";
    case "ceo_fraud":
      return "fraude-au-president";
    case "phishing":
      return "hameconnage";
    case "lookalike":
      return "domaine-sosie";
    case "partner_request":
      return "entreprise-usurpee";
  }

  // Pas de catégorie (anciennes alertes) : même priorité que categoryFromRules, puis le reste.
  if (has("iban.", "message.bank_change_request", "network.uncertified_iban")) return isInvoice ? "fausse-facture" : "faux-rib";
  if (has("calendar.claimed_sender_absent", "identity.member_impersonation", "message.authority_claim", "message.confidentiality")) return "fraude-au-president";
  if (has("message.credential_request")) return "hameconnage";
  if (has("domain.lookalike", "network.uncertified_domain", "domain.young")) return "domaine-sosie";
  if (isInvoice || has("amount.", "counterparty.")) return "fausse-facture";
  if (has("email.auth_failed", "email.reply_to_mismatch")) return "hameconnage";

  if (/usurp/.test(title)) return "entreprise-usurpee";
  if (/sosie|domaine/.test(title)) return "domaine-sosie";
  if (/\brib\b|iban/.test(title)) return "faux-rib";
  if (/\bsim\b/.test(title)) return "changement-de-sim";
  if (/mot de passe|identifiant|lien/.test(title)) return "hameconnage";
  return null;
}
