# Sentinelle — liste des fonctionnalités

> À jour au 6 décembre 2026.
> **Pour qui** : `TPE` = mise en avant pour les entreprises de moins de 10 personnes (mode TPE automatique) ; `Avancé` = replié dans un menu « Réglages avancés » pour les TPE, visible directement au-delà de 10 personnes ; `Partenaire` = espace cabinet, assureur ou banque.
> **État** : ✅ réel · 🧪 simulé en démo (étiqueté dans l'interface) · 🔜 prévu.

## 1. Accès et compte
| Fonctionnalité | Pour qui | État |
|---|---|---|
| Connexion par code à 6 chiffres sur l'adresse professionnelle (messageries personnelles refusées) | Tous | ✅ |
| Connexion par mot de passe (option) | Tous | ✅ |
| Connexion Google Workspace / Microsoft 365 (comptes pro uniquement) | Tous | 🔜 (boutons en place, activation des fournisseurs à faire) |
| Connexion ProConnect (identité professionnelle de l'État) | Tous | 🔜 (convention avec l'administration) |
| Inscription en 3 étapes par SIREN, avec autocomplétion de l'entreprise | Tous | ✅ |
| Inscription via un partenaire agréé (cabinet, assureur, banque) | Tous | ✅ |
| Validation des actions sensibles sur le téléphone (code à 2 chiffres) | Tous | ✅ |
| Rôles (6), garde-fous hiérarchiques | Avancé | ✅ |
| Raccourcis de démo (« demo », « trr », « cabinet », « banque ») | Démo | 🧪 |

## 2. Identité d'entreprise de confiance
| Fonctionnalité | Pour qui | État |
|---|---|---|
| Certification en 5 étapes, niveaux 1 à 4 | TPE | ✅ |
| Étape 1 : SIREN vérifié au registre (Sirene) | TPE | ✅ (entreprises fictives en démo) |
| Étape 2 : domaine prouvé par enregistrement DNS | TPE | ✅ |
| Étape 3 : IBAN prouvé par la banque (open banking) | TPE | 🧪 |
| Étape 4 : contacts de confiance vérifiés par SMS | TPE | 🧪 |
| Étape 5 : dirigeant comparé au Registre national des entreprises | TPE | ✅ |
| Étape 5 : preuve d'identité (identité numérique, pièce et selfie) | TPE | 🧪 |
| Étape 5 : attestation d'identité par le cabinet ou la banque | TPE | ✅ |
| Fiche publique officielle `/v/<entreprise>` | TPE | ✅ |
| Badge « Entreprise vérifiée » à poser sur son site (rouge s'il est copié) | TPE | ✅ |
| Changement de RIB certifié, diffusé à tous les clients reliés | TPE | ✅ |
| Annuaire des entreprises (base Sirene + membres du réseau) | TPE | ✅ |

## 3. Protection
| Fonctionnalité | Pour qui | État |
|---|---|---|
| Analyse des mails, virements, IBAN et factures électroniques | TPE | ✅ |
| Score déterministe et explication en français par l'IA | TPE | ✅ (texte de secours sans clé IA en ligne) |
| « À traiter » : boîte unique, alertes routées vers les bonnes personnes | TPE | ✅ |
| Demande de confirmation au vrai partenaire (« C'est bien nous » / « Ce n'est pas nous ») | TPE | ✅ |
| Écran « Vérifier » (IBAN, mail, numéro, site) pensé pour le mobile | TPE | ✅ |
| **Transférer pour vérifier** : transférer un mail à `verifier@…` et recevoir le verdict | TPE | 🧪 (dans la messagerie simulée) |
| **« J'ai payé un fraudeur »** : procédure d'urgence avec minuteur et dossier pré-rempli | TPE | ✅ |
| **Dossier de preuves** d'une alerte (PDF imprimable, CSV, JSON) avec empreinte SHA-256, pour la banque, la police ou l'assureur | TPE | ✅ |
| **Journal des alertes** exportable en CSV (90 jours) | TPE | ✅ |
| Surveillance des domaines sosies | TPE | 🧪 (aucune requête DNS réelle en démo) |
| Âge des domaines (RDAP) | TPE | ✅ |
| Annonces légales des fournisseurs (BODACC) | TPE | ✅ (démo : annonces simulées pour les entreprises fictives) |
| N° de TVA calculé et vérifié (VIES) | TPE | ✅ |
| Attestation URSSAF des fournisseurs | TPE | 🧪 |
| Contrôle de changement de carte SIM sur les numéros de rappel | TPE | 🧪 |
| Aides de saisie : IBAN (fautes de frappe), téléphone (surtaxé), mail (fautes de domaine), adresse | TPE | ✅ |
| Niveau de vigilance (Détendu / Équilibré / Strict) | TPE | ✅ |
| Règles détaillées (poids, activation, formule) | Avancé | ✅ |
| Équipe : absences et déplacements (fraude au président) | TPE | ✅ |
| Équipe : organigramme, plafonds, destinataires par catégorie, logiciel RH | Avancé | ✅ (logiciel RH de démo 🧪) |

## 4. Base de menaces
| Fonctionnalité | Pour qui | État |
|---|---|---|
| Recherche (domaine, mail, IBAN, téléphone, lien), statuts « signalé » / « confirmé » | TPE | ✅ |
| Signalement, preuves conservées, procédure de contestation | TPE | ✅ |
| Jamais de liste publique en clair ni d'identité de qui a signalé | Tous | ✅ |
| Indicateurs (base de menaces + protection de l'entreprise) | Avancé | ✅ |

## 5. Valeur visible et formation
| Fonctionnalité | Pour qui | État |
|---|---|---|
| Argent protégé et bilan de la semaine sur l'accueil | TPE | ✅ |
| Score de résilience et prochaines actions | TPE | ✅ |
| Cas de la semaine tiré d'une vraie alerte, modules avec quiz | TPE | ✅ |
| **Newsletter « Le mois de la fraude »** : chiffres du réseau et réflexes, abonnement | Tous | ✅ (envoi mensuel 🔜, pas de serveur mail) |

## 6. Interconnexion
| Fonctionnalité | Pour qui | État |
|---|---|---|
| Connecteurs messagerie, banque, compta (parcours d'ajout) | TPE | 🧪 |
| Connecteurs CRM et logiciel RH | Avancé | 🧪 |
| Facture électronique : copie des factures reçues (norme EN 16931) et contrôle de l'IBAN | TPE | 🧪 (plateforme de démo) |
| API publique (événements, webhooks, vérification instantanée), clés d'API | Avancé | ✅ |
| Import FEC / CSV | TPE | 🔜 |

## 7. Partenaires (cabinets, assureurs, banques)
| Fonctionnalité | Pour qui | État |
|---|---|---|
| Habilitation (Ordre des experts-comptables, ORIAS, ACPR) | Partenaire | 🧪 |
| Portefeuille : équiper ses clients par SIREN, agrégats uniquement | Partenaire | ✅ |
| Graphe des liens entre clients | Partenaire | ✅ |
| Attestation d'identité, et d'IBAN pour la banque à l'ouverture du compte pro | Partenaire | ✅ |

## 8. Expérience
| Fonctionnalité | Pour qui | État |
|---|---|---|
| Application installable (PWA), barre d'onglets mobile, bouton central « Vérifier » | Tous | ✅ |
| Mode TPE automatique (< 10 personnes) : l'essentiel d'abord, le reste replié | TPE | ✅ |
| Recherche ⌘K | Tous | ✅ |
| Présence des collègues en temps réel | Tous | ✅ |
| Micro-animations, sans dégradés | Tous | ✅ |
| Bureau simulé (messagerie, agenda, banque, factures, sites) avec Sentinelle activable | Démo | 🧪 |
