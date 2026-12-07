# Dossier juridique (brouillons de travail)

> **Statut : brouillons préparés par l'équipe produit. Aucun de ces documents n'a été relu ni validé par un avocat
> ou un délégué à la protection des données.** Ils servent à préparer cette relecture, pas à la remplacer.
> Les textes cités sont à revérifier sur Légifrance, EUR-Lex et cnil.fr au moment de la décision.

| Fichier | Contenu | Obligatoire ? |
|---|---|---|
| `registre-des-traitements.md` | Registre (RGPD art. 30), volet responsable et volet sous-traitant | Oui |
| `accord-sous-traitance-brouillon.md` | Brouillon d'accord de sous-traitance proposé aux entreprises clientes (RGPD art. 28) | Oui, avant clients réels |
| `aipd-plan.md` | Plan des trois analyses d'impact (RGPD art. 35) : base de menaces, analyse des communications, vérification d'identité | Oui, avant clients réels |

## Ce qui existe déjà dans le produit (7 décembre 2026)

- Pages publiques : `/conditions` (conditions d'utilisation), `/mentions-legales`, `/confidentialite`,
  `/confidentialite/contestation` (contestation sans compte).
- Preuves : table `consent_records` (acceptation des conditions et accord partenaire, avec version et date),
  colonnes de preuve de la lettre mensuelle (double inscription), migration `20261207000026_consent_records.sql`.
- Contestation : statuts `pending_email` → `open` → `in_review` (inscription suspendue) → `accepted` (retirée) /
  `rejected` (maintenue, motivée). Dès la confirmation par le demandeur : mail à l'équipe (`DISPUTES_TEAM_EMAIL`,
  à défaut `MAIL_FROM`) avec un lien d'examen personnel `/confidentialite/contestation/examen?t=…` (mettre en examen,
  retirer, maintenir avec motif), accusé de réception au demandeur avec la date limite (un mois), puis mail à chaque
  étape. La suspension n'est **pas** automatique à la confirmation : un fraudeur pourrait sinon faire taire sa propre
  inscription (RGPD art. 18(2)). File des demandes de plus de 20 jours : `select * from public.disputes_overdue;`
  (rappelée dans chaque mail à l'équipe). Outil SQL de secours : `select public.review_dispute('<id>', '<statut>', '<motif>');`
  (ne prévient pas le demandeur : lui écrire).
- Droits d'accès et de portabilité : `select public.export_personal_data('<user uuid>', null);` ou
  `select public.export_personal_data(null, '<adresse>');` pour un non-utilisateur (clé `service_role`). Pas encore
  d'écran en libre-service ni d'effacement par personne.
- Versions des textes : `src/app/conditions/version.ts`. Changer un texte = changer sa version.

## Ce que seule l'équipe peut fournir (bloquant avant ouverture réelle)

1. Structure juridique de l'éditeur : dénomination, forme, capital, siège, SIREN/RCS, téléphone, contact,
   directeur de la publication (personne physique), référent RGPD.
2. Région réelle de chaque projet Supabase et région des fonctions Vercel (captures datées).
3. Accords de sous-traitance des prestataires (Vercel, Supabase, Brevo, Cloudflare), preuves d'inscription
   au Data Privacy Framework, clause de repli (clauses contractuelles types).
4. Décision sur la base de menaces pour les personnes physiques (RGPD art. 10, loi Informatique et Libertés art. 46) :
   voir `aipd-plan.md`, section 1.
5. Personne chargée d'examiner les contestations et de répondre aux demandes de droits (délai légal : un mois).
6. Durées de conservation définitives. Déjà codé (migration 0026, `purge_expired_personal_data()`, planifiée
   chaque nuit par pg_cron) : limites d'usage (1 jour), demandes non confirmées de la lettre et des contestations
   (30 jours), codes de l'inscription (30 jours après expiration), base de menaces (24 mois sans nouveau
   signalement, sauf contestation en cours), mails analysés (13 mois), enquêtes et alertes (3 ans, sauf alerte
   ouverte), journal d'audit et appareils déconnectés (12 mois), contestations (5 ans après la décision), adresses
   désinscrites de la lettre (3 ans), preuves d'acceptation (5 ans après la fermeture du compte : la preuve survit
   au compte, sans lien vers lui). Reste à coder : suppression du compte et des données de l'entreprise après la fin
   du contrat. **Ces purges ne s'appliquent en ligne qu'une fois la migration poussée : pousser la migration AVANT
   de déployer le code** (sinon la lettre et l'accord partenaire échouent).
7. Clause de responsabilité et tribunal compétent des conditions d'utilisation (signalés « à compléter »).
