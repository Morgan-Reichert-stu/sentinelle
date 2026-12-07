# Accord de sous-traitance des données (brouillon)

> **Brouillon non validé par un avocat.** Trame à faire relire avant toute signature. Base : RGPD art. 28(3).
> Les éléments entre crochets sont à compléter par l'équipe. Ne pas présenter ce texte comme définitif.

## 1. Parties

- **Le Client**, responsable du traitement : l'entreprise qui utilise Sentinelle. [Dénomination, SIREN, représentant]
- **Le Prestataire**, sous-traitant : [éditeur de Sentinelle, voir mentions légales].

## 2. Objet

Le Prestataire traite, pour le compte du Client et sur ses seules instructions, les données que le Client soumet à
l'analyse anti-fraude : mails, paiements et IBAN, factures reçues, fiches de partenaires, équipe et absences.
Les traitements dont le Prestataire est lui-même responsable (compte, sécurité, base de menaces, annuaire, lettre,
contestations) sont hors du présent accord et décrits dans la politique de confidentialité.

## 3. Description du traitement

| Élément | Contenu |
|---|---|
| Nature | Collecte via connecteurs, import ou API ; stockage ; analyse par règles ; alerte |
| Finalité unique | Repérer les situations de fraude (faux RIB, fraude au président, usurpation, hameçonnage) |
| Personnes concernées | Salariés du Client, interlocuteurs et fournisseurs du Client |
| Catégories de données | Identité et coordonnées professionnelles, contenu et métadonnées de mails, IBAN, montants, données de facture, absences (sans motif) |
| Données sensibles | Aucune attendue. Le Client s'engage à ne pas transmettre le motif des absences. |
| Durée | Durée du contrat ; durées détaillées à l'annexe 1 |

## 4. Obligations du Prestataire

1. Ne traiter les données que sur instruction documentée du Client, y compris pour les transferts hors UE ; informer
   le Client si une instruction lui paraît contraire au RGPD.
2. Ne pas réutiliser les données pour ses propres finalités. **Point à trancher** : la remontée d'un signalement vers la
   base de menaces partagée se fait uniquement sur action volontaire d'un utilisateur du Client (« Signaler »),
   qui la décide ; le Prestataire devient alors responsable de l'inscription. À faire valider.
3. Confidentialité : les personnes autorisées sont nommées, tenues au secret, et leurs accès journalisés.
4. Sécurité (art. 32) : voir annexe 2.
5. Sous-traitants ultérieurs : liste à l'annexe 3 ; information préalable de tout ajout ou remplacement,
   avec un délai de [30] jours pour s'y opposer.
6. Aide au Client pour répondre aux demandes de droits, aux analyses d'impact et aux consultations de la CNIL.
7. Violation de données : notification au Client dans les meilleurs délais et au plus tard [48] heures après en avoir
   eu connaissance, avec les éléments de l'art. 33(3).
8. Fin du contrat : au choix du Client, restitution (export) puis suppression sous [30] jours, sauf obligation légale.
   **L'export n'est pas encore développé** : à livrer avant signature.
9. Mise à disposition des informations nécessaires pour démontrer le respect de l'accord ; audits [une fois par an,
   préavis de 30 jours, à la charge du Client].

## 5. Obligations du Client

- Fournir une base légale aux traitements confiés, informer ses salariés (Code du travail, art. L. 1222-4) et
  consulter son CSE le cas échéant (art. L. 2312-38). Le Prestataire fournit un modèle d'information.
- Ne connecter que les boîtes et comptes nécessaires.

## Annexe 1. Durées (proposées)

Mails et métadonnées : 13 mois. Enquêtes et alertes : 3 ans. Données de facture : durée choisie par le Client
(10 ans si elles valent pièce comptable). Équipe et formations : durée du contrat.

## Annexe 2. Mesures de sécurité

Cloisonnement par entreprise (RLS), chiffrement des échanges, double authentification, validation sur téléphone des
actions bancaires, journal d'audit, limites d'usage, codes hachés et expirants. [Compléter après test d'intrusion.]

## Annexe 3. Sous-traitants ultérieurs

| Prestataire | Rôle | Pays | Garantie |
|---|---|---|---|
| Vercel Inc. | Exécution du code serveur | États-Unis | [DPF / clauses types] |
| Supabase Inc. | Base de données, authentification | [région à confirmer] | [DPF / clauses types] |
| Brevo | Mails transactionnels | France | — |
