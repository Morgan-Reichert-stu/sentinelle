# Analyses d'impact (AIPD) : plan de travail

> **Plan de travail non validé.** Base : RGPD art. 35 et 36, liste de la CNIL des traitements soumis à AIPD.
> Plusieurs critères de risque élevé sont réunis (évaluation de personnes, données d'infractions, données financières,
> croisement de sources, surveillance de communications de salariés, technologie innovante) : trois AIPD sont à mener
> avant l'ouverture à de vrais clients. Outil conseillé : logiciel PIA de la CNIL.

Pour chacune : 1. description, 2. nécessité et proportionnalité, 3. risques (accès illégitime, modification non
désirée, disparition) pour les personnes, 4. mesures, 5. risque résiduel, 6. avis du référent RGPD, 7. décision
(consultation préalable de la CNIL si le risque résiduel reste élevé).

## 1. Base de menaces partagée (priorité 1)

- **Question bloquante** : données relatives à des infractions (RGPD art. 10 ; loi Informatique et Libertés art. 46).
  Options à arbitrer avec un avocat :
  1. *Prudente* : ne partager que domaines, liens et IBAN d'entreprises ; e-mails nominatifs, numéros et IBAN de
     particuliers restent locaux à l'entreprise victime ;
  2. *Encadrée* : partage des personnes physiques après avis écrit, AIPD et, si besoin, consultation de la CNIL ;
  3. *Sources publiques* uniquement, licences vérifiées.
- Mesures déjà en place : pas de liste en clair, consultation unitaire, auteur jamais révélé, contestation publique sans
  compte, statut « en examen » qui suspend l'effet de l'inscription, décision motivée envoyée par mail, écran
  d'examen pour l'équipe (lien personnel), file des demandes de plus de 20 jours (`disputes_overdue`).
- Mesures à ajouter : HMAC avec secret serveur, expiration des inscriptions, preuve jointe au signalement, niveau de
  vérification minimal pour signaler, seuil avant alerte réseau, libellés factuels (« signalé par N entreprises »),
  information préalable de la personne quand elle est joignable.

## 2. Analyse des communications et des paiements (priorité 2)

- Personnes : salariés du client (secret des correspondances, Code pénal art. 226-15), interlocuteurs.
- Proportionnalité : lecture limitée aux boîtes connectées, analyse par règles, aucune décision automatique
  (l'outil alerte, ne bloque pas), pas d'IA externe en ligne aujourd'hui.
- Mesures à ajouter : purge à 13 mois, modèle d'information des salariés, minimisation du contenu conservé,
  journal des consultations d'un mail.

## 3. Vérification d'identité (priorité 3, avant de brancher un prestataire)

- Données biométriques (selfie) : art. 9, consentement explicite, alternative sans biométrie proposée
  (attestation du cabinet ou de la banque, courrier au siège).
- Prestataire certifié (référentiel ANSSI), accord de sous-traitance, durée de conservation minimale
  (résultat seulement, pas la pièce).
- Aujourd'hui simulé en démonstration : aucune donnée biométrique traitée.
