/** Questions fréquentes : copie du contenu de src/app/questions/page.tsx (réponses vérifiées dans le code). */
export type Q = { q: string; text: string; links?: { href: string; label: string }[] };
export type Theme = { id: string; title: string; lead: string; items: Q[] };

export const THEMES: Theme[] = [
  {
    id: "prix",
    title: "Prix et installation",
    lead: "Ce que ça coûte à votre entreprise, et ce qu'il faut installer.",
    items: [
      {
        q: "Combien coûte Sentinelle pour mon entreprise ?",
        text: "Rien. La page de votre entreprise, sa vérification et la protection sont gratuites pour les TPE et PME. Ce sont les banques, les experts-comptables et les assureurs qui financent : une fraude évitée chez leurs clients leur évite aussi un sinistre ou un litige.",
        links: [{ href: "/v2#tarifs", label: "Voir les tarifs" }],
      },
      {
        q: "Et si ma banque n'est pas partenaire ?",
        text: "C'est gratuit quand même. Vous créez la page de votre entreprise vous-même et prouvez chaque élément : SIREN, adresse pro, domaine, IBAN, dirigeant. Une banque, un cabinet ou un assureur partenaire peut seulement attester certains éléments pour aller plus vite. Votre entreprise ne paie jamais, dans les deux cas.",
        links: [{ href: "/signup", label: "Créer ma page gratuite" }],
      },
      {
        q: "Faut-il installer un logiciel ?",
        text: "Non. Sentinelle s'ouvre dans votre navigateur. Sur téléphone, vous pouvez l'ajouter à l'écran d'accueil comme une application.",
      },
    ],
  },
  {
    id: "service",
    title: "Ce que fait Sentinelle",
    lead: "Ce qu'il regarde, ce qu'il vous dit, et ce qu'il ne fait jamais.",
    items: [
      {
        q: "Sentinelle peut-il bloquer mes paiements ?",
        text: "Non. Sentinelle alerte, il ne bloque jamais. Il explique pourquoi une situation est suspecte et ce qu'il faut faire. C'est toujours vous qui décidez.",
      },
      {
        q: "Que vérifie Sentinelle avant un virement ?",
        text: "La situation entière : l'adresse de l'expéditeur et l'âge de son domaine, l'IBAN comparé à celui que le fournisseur a certifié, vos habitudes de paiement, les annonces légales du fournisseur et les signalements du réseau. Le verdict vient de règles fixes. L'assistant l'explique, mais il ne peut pas le changer.",
        links: [{ href: "/v2/comment-ca-marche", label: "Comment ça marche" }],
      },
      {
        q: "Comment savoir si la demande vient vraiment de mon fournisseur ?",
        text: "Depuis l'alerte, demandez-lui confirmation en un clic. S'il répond « C'est bien nous », l'alerte se ferme. S'il répond « Ce n'est pas nous », la fraude est confirmée, signalée au réseau, et il est prévenu qu'on se fait passer pour lui.",
      },
      {
        q: "Mon fournisseur n'utilise pas Sentinelle. Ça marche quand même ?",
        text: "Oui. Sentinelle s'appuie aussi sur les registres publics, la base de menaces et vos habitudes de paiement. Votre fournisseur peut confirmer une demande depuis un simple lien reçu par mail, sans créer de compte. Vous pouvez aussi l'inviter depuis sa fiche.",
      },
      {
        q: "Et si quelqu'un se fait passer pour mon entreprise ?",
        text: "Quand un client répond « Ce n'est pas nous » à une demande faite en votre nom, vous recevez une alerte d'usurpation. Le badge « Entreprise vérifiée » de votre site s'affiche en rouge s'il est copié sur un autre site.",
        links: [{ href: "/guide/entreprise-usurpee", label: "Guide : mon entreprise est usurpée" }],
      },
    ],
  },
  {
    id: "donnees",
    title: "Vos données",
    lead: "Ce que Sentinelle lit, où c'est stocké, et qui le voit.",
    items: [
      {
        q: "Lisez-vous mes mails ?",
        text: "Sentinelle ne lit que ce qu'on lui transmet pour analyse : l'expéditeur, l'objet et le texte d'un mail. Il ne peut ni envoyer, ni supprimer, ni déplacer un mail. Il ne se branche pas encore directement sur votre messagerie : aujourd'hui, vous collez une adresse ou un IBAN à vérifier, ou votre logiciel connecté les transmet.",
        links: [{ href: "/connecteurs", label: "Connecteurs et API" }],
      },
      {
        q: "Où sont stockées mes données ?",
        text: "La base de données est chez Supabase, dans l'Union européenne (Francfort). Le site est servi par Vercel, une société américaine. Sentinelle est conçu en France.",
        links: [{ href: "/v2/securite", label: "Sécurité et données" }],
      },
      {
        q: "Mon expert-comptable ou ma banque voit-il mes mails ?",
        text: "Non. Un partenaire que vous avez accepté ne voit que des indicateurs : votre niveau de vérification, votre score de résilience (une note de protection sur 100), le nombre d'alertes et leur gravité. Jamais vos mails, vos IBAN ni vos montants. Vous pouvez lui retirer l'accès à tout moment.",
      },
      {
        q: "Qui voit les signalements de fraude ?",
        text: "Personne ne peut consulter une liste. On peut seulement demander si une valeur précise est connue : un IBAN, une adresse mail, un domaine, un numéro ou un lien. L'entreprise qui a signalé n'est jamais révélée.",
      },
      {
        q: "Mon entreprise est signalée à tort. Que faire ?",
        text: "Contestez le signalement depuis votre espace, rubrique Protection. Il est marqué « contesté » pendant l'examen, et retiré s'il n'est pas fondé.",
      },
      {
        q: "Revendez-vous mes données ?",
        text: "Non. Pas de publicité, pas de revente, pas de traceur publicitaire. Le site n'utilise que les cookies nécessaires à son fonctionnement.",
        links: [{ href: "/confidentialite", label: "Politique de confidentialité" }],
      },
    ],
  },
  {
    id: "victime",
    title: "Si vous êtes déjà victime",
    lead: "Les premiers gestes, dans l'ordre. Chaque heure compte.",
    items: [
      {
        q: "J'ai payé sur un faux RIB. Que faire tout de suite ?",
        text: "Appelez votre banque maintenant et demandez le « rappel des fonds » du virement. Portez plainte ensuite, signalez l'arnaque sur Cybermalveillance.gouv.fr, et prévenez votre assureur : un contrat peut couvrir la perte.",
        links: [{ href: "/guide/deja-paye", label: "Guide : j'ai déjà payé" }],
      },
      {
        q: "Sentinelle peut-il récupérer mon argent ?",
        text: "Non : seule votre banque peut tenter le rappel des fonds. Sentinelle vous aide à agir vite, avec un parcours d'urgence étape par étape et un dossier de preuves de l'alerte (PDF, CSV ou JSON) à remettre à la banque, à la police ou à l'assureur.",
      },
      {
        q: "J'ai cliqué sur un lien douteux. Que faire ?",
        text: "Changez tout de suite le mot de passe concerné, depuis le vrai site, et activez la double authentification. Si vous avez ouvert une pièce jointe, débranchez l'ordinateur du réseau et faites-le vérifier. Prévenez votre équipe : le dire vite protège tout le monde.",
        links: [{ href: "/guide/j-ai-clique", label: "Guide : j'ai cliqué" }],
      },
    ],
  },
  {
    id: "partenaires",
    title: "Pour les partenaires",
    lead: "Experts-comptables, banques et assureurs qui équipent leurs clients.",
    items: [
      {
        q: "Je suis expert-comptable. Comment équiper mes clients ?",
        text: "Inscrivez votre cabinet comme partenaire. Votre habilitation est vérifiée, puis vous équipez vos clients par leur SIREN. Chaque client voit ce que vous verrez et ne verrez jamais, puis accepte ou refuse.",
        links: [{ href: "/signup?partenaire=1", label: "Inscrire mon cabinet" }],
      },
      {
        q: "Que peut attester une banque ?",
        text: "À l'ouverture d'un compte pro, la banque atteste l'identité de son client, son dirigeant et son IBAN, seulement si le SIREN correspond. Il ne reste au client qu'à prouver son nom de domaine pour atteindre le niveau de vérification le plus haut.",
        links: [{ href: "/partenaires-reseau#banques", label: "L'offre pour les banques" }],
      },
      {
        q: "Peut-on brancher Sentinelle sur nos outils ?",
        text: "Oui, par l'API publique : vérifier un IBAN ou un mail avant de l'enregistrer, ou transmettre les nouveaux IBAN et factures à analyser. Chaque clé a ses droits et sa limite de requêtes, et sa création se confirme sur le téléphone.",
        links: [{ href: "/connecteurs", label: "Connecteurs et API" }],
      },
    ],
  },
];
