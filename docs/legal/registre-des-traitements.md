# Registre des activités de traitement (brouillon)

> **Brouillon non validé** par un avocat ni par un délégué à la protection des données. Base : RGPD art. 30.
> Modèle de la CNIL à reprendre pour la version définitive. Les cases « À compléter » relèvent de l'équipe.

## Identification

| Rubrique | Valeur |
|---|---|
| Responsable du traitement | À compléter (éditeur, voir mentions légales) |
| Représentant légal | À compléter |
| Référent RGPD / DPO | À compléter (pas de DPO désigné à ce stade ; obligation à réévaluer avec le volume) |
| Contact pour les droits | À compléter (adresse dédiée, lue par une personne nommée) |
| Date de mise à jour | 7 décembre 2026 |

## Volet A. Sentinelle responsable du traitement

| N° | Traitement | Finalité | Personnes concernées | Données | Base légale | Destinataires | Durée proposée | Appliquée ? |
|---|---|---|---|---|---|---|---|---|
| A1 | Comptes et authentification | Ouvrir et sécuriser l'accès | Utilisateurs | Identité, mail pro, téléphone de confiance, facteurs, appareils (empreinte de cookie, réseau /24) | Contrat ; intérêt légitime (sécurité) | Équipe technique ; Supabase, Vercel, Brevo | Durée du contrat + 30 j ; appareils 12 mois | Non |
| A2 | Journal d'audit | Traçabilité des actions sensibles | Utilisateurs | Auteur, action, objet, date | Intérêt légitime (sécurité, preuve) | Administrateurs de l'entreprise | 12 mois | Non |
| A3 | Limites d'usage | Freiner les robots | Visiteurs | Clé (action + IP ou adresse), compteur | Intérêt légitime | — | 1 jour | **Oui** |
| A4 | Vérification de l'entreprise et du droit d'inscrire | Empêcher les usurpations | Utilisateurs, dirigeants (RNE), dirigeant désigné par un mandataire | SIREN, nom déclaré, résultat de comparaison, nom/qualité du dirigeant inscrit, nom et mail du dirigeant désigné | Contrat ; intérêt légitime | — ; API publiques (SIREN, domaine, adresse, TVA seulement) | Durée du contrat | Non |
| A5 | Vérification d'identité (prestataire, à brancher) | Prouver l'identité du dirigeant | Utilisateurs | Pièce, selfie (biométrie), identité numérique | Contrat ; **consentement explicite si biométrie (art. 9)** | Prestataire certifié (à choisir) | À définir | — (simulé) |
| A6 | Base de menaces partagée | Prévenir la fraude entre membres | Personnes et entreprises visées par un signalement | Empreinte de l'identifiant (SHA-256 aujourd'hui, HMAC prévu), type, statut, compteurs, catégorie | Intérêt légitime ; **art. 10 non résolu pour les personnes physiques** | Membres (consultation unitaire seulement) | 24 mois sans nouveau signalement | Non |
| A7 | Alertes réseau entre clients | Prévenir les clients visés par une même fraude | Interlocuteurs des clients | Empreintes d'IBAN, SIREN, domaines ; fiches concernées | Intérêt légitime | Clients concernés (sans l'auteur du signalement) | 3 ans | Non |
| A8 | Contestations | Exercice des droits, exactitude | Demandeurs (avec ou sans compte) | Nom, mail, motif, statut, décision | Obligation légale | Équipe chargée de l'examen | 5 ans | Non |
| A9 | Annuaire (Sirene) | Retrouver une entreprise | Personnes morales uniquement | Données Sirene diffusibles | Intérêt légitime ; données ouvertes | Utilisateurs | Mise à jour continue | — |
| A10 | Espace partenaire | Suivi de clients par un cabinet, un assureur, une banque | Entreprises clientes | Indicateurs agrégés (niveau, score, nombre et gravité des alertes) | Accord de l'entreprise (case distincte, révocable) ; contrat partenaire | Partenaire accepté | Durée de l'accord | Non |
| A11 | Lettre mensuelle | Information sur la fraude | Abonnés | Mail, dates de demande et de confirmation, version du texte | Consentement (double inscription) | Brevo (à l'envoi) | Actif tant qu'abonné ; non confirmé 30 j | Non |
| A12 | Preuves d'acceptation | Prouver l'accord (conditions, partenaire) | Utilisateurs | Utilisateur, objet, version, date | Obligation de preuve (art. 7(1)) ; intérêt légitime | — | Contrat + 5 ans | Non |
| A13 | Contacts commerciaux partenaires | Devis | Contacts professionnels | Identité, fonction, coordonnées | Intérêt légitime (B2B) | Équipe commerciale | 3 ans sans contact | Non |

## Volet B. Sentinelle sous-traitant (pour le compte de l'entreprise cliente)

| N° | Traitement | Responsable | Personnes concernées | Données | Sous-traitants ultérieurs | Durée proposée |
|---|---|---|---|---|---|---|
| B1 | Analyse des mails | Entreprise cliente | Salariés, expéditeurs | Métadonnées, contenu, en-têtes, pièces de type RIB/facture | Supabase, Vercel | 13 mois |
| B2 | Analyse des paiements et IBAN | Entreprise cliente | Fournisseurs, bénéficiaires | IBAN, montants, dates | Supabase, Vercel | 3 ans (enquêtes) |
| B3 | Factures reçues (copie des données) | Entreprise cliente | Émetteurs | Données EN 16931, IBAN de paiement | Supabase, Vercel | 10 ans si pièce comptable conservée par le client, sinon 3 ans |
| B4 | Fiches partenaires et interlocuteurs | Entreprise cliente | Contacts des tiers | Nom, fonction, mail, téléphone | Supabase, Vercel | Durée du contrat |
| B5 | Équipe, absences, logiciel RH | Entreprise cliente | Salariés | Rôle, responsable, absences (**jamais le motif**) | Supabase, Vercel | Durée du contrat |
| B6 | Formations | Entreprise cliente | Salariés | Module, score, date (sans classement) | Supabase, Vercel | Durée du contrat |

## Transferts hors Union européenne

| Prestataire | Pays | Garantie | Preuve archivée |
|---|---|---|---|
| Vercel Inc. | États-Unis | Data Privacy Framework si inscrit ; sinon clauses types | À compléter (capture datée de la liste DPF, DPA signé) |
| Supabase Inc. | États-Unis (société) ; serveurs à confirmer | Idem | À compléter (région de chaque projet) |
| Cloudflare Inc. | États-Unis | Idem | À compléter |
| Brevo | France | — | DPA à archiver |
| Anthropic | États-Unis | — | **Non utilisé en ligne aujourd'hui** ; à ajouter avant toute activation |

## Mesures de sécurité (résumé, art. 32)

RLS sur toutes les tables, écritures sensibles côté serveur, codes hachés et expirants, double authentification,
validation sur téléphone des actions bancaires, limites d'usage, journal d'audit. Points ouverts : HMAC avec secret
pour la base de menaces, purges, export et effacement, procédure de violation de données (72 h), accès nominatifs
à la clé `service_role`.
