# Suivi de la consolidation (7 décembre 2026)

Rapport d'audit complet : https://claude.ai/artifact/Fw6iomTk87niby29UCWLdv (privé, à partager depuis la page).
Travail arrêté volontairement en cours de route (crédits) : six équipes d'agents ont corrigé leur domaine, chacune vérifiée par un auditeur indépendant.

## Dernières notes (auditeur indépendant, sur 10)

| Domaine | Note | Passes |
| --- | --- | --- |
| Expérience du site | 7 | 3 (+ une 4e interrompue) |
| Propreté du code | 7 | 3 (+ une 4e interrompue) |
| Architecture | 7,4 | 3 (+ une 4e interrompue) |
| Sécurité et base | 7,2 | 1 (2e interrompue) |
| Légal | 7,3 | 1 (2e interrompue) |
| Accessibilité | 7,8 | 1 (2e interrompue) |

Les notes ont peu bougé surtout parce que chaque vérificateur ajoutait de nouveaux points ; la plupart des constats critiques d'origine sont traités.

## Ce qui a été fait (résumé)
- Sécurité / base : migrations locales 0027 et 0028 « trust lock » (colonnes de confiance non modifiables par le client), garde de connexion par adresse (`src/core/security/login-guard.ts`), règles de confiance du réseau (`src/core/network/trust-rules.ts`).
- Architecture : pages d'erreur et 404 en français, reprise des analyses bloquées (`src/core/events/recovery.ts`, `/api/cron/recover-events`, cron quotidien Vercel, `CRON_SECRET` posé sur les deux projets), proxy allégé sur les pages publiques, badge en cache, CI GitHub (`.github/workflows/ci.yml`).
- Propreté : code mort et dépendances inutiles retirés, aides partagées dans `src/lib` (SIREN, IP, IBAN de démo, FEC, état d'action, requêtes), Vitest et premiers tests (`tests/`), Prettier.
- Accessibilité : `/login` avec repères et lien d'évitement, bandeau cookies au zoom, erreurs reliées aux champs, contrastes, déclaration corrigée.
- Expérience du site : promesses honnêtes (mails, durée de vérification), « Gratuit » dans le hero, libellé d'action unifié, parcours partenaire, Nouveautés en liste.
- Légal : page `/conditions`, accords séparés et enregistrés à l'inscription (migration 0026), contestation publique (`/confidentialite/contestation`), lettre avec double confirmation, brouillons `docs/legal/`.
- Nouveau : fenêtre de bienvenue (première visite) et questionnaire anonyme `/site/questionnaire`.

## Ce qui reste (code)
- Expérience : texte « environ 3 minutes » encore dans `signup-form.tsx` ; statistique Allianz sur `/login` ; libellés « Créer ma page gratuite » restants (login, connecteurs, rejoindre, sécurité) ; « faux patron » dans `manifest.ts` et Observatoire ; jargon SHA-256 sur l'Observatoire ; bouton « Rechercher » trop large sur mobile à l'inscription.
- Propreté : brancher `must()` / `ActionResult` (helpers encore sans appelant) ; fusionner les deux `client-ip` ; retirer la copie du contrôle SIREN de `signup-form.tsx` ; régénérer `database.types.ts` après 0026 puis supprimer `legalDb` ; découper `signup-form.tsx` ; Prettier sur tout `src`.
- Architecture : afficher les analyses en échec dans « À traiter » (`getUnfinishedAnalyses` non appelé) ; réserver un événement de façon atomique dans l'orchestrateur ; éviter deux alertes ouvertes sur le même objet ; délais du client IA et `maxDuration` ; limiter la requête ⌘K ; mails de connexion dans `after()`.
- Sécurité, légal, accessibilité : reprendre les listes « remaining » de leurs auditeurs (journal du workflow) ; exiger la 2FA (aal2) dans les règles RLS ; limiter la création d'entreprises.
- Mention dans la politique de confidentialité de la clé locale `sentinelle-questionnaire-propose`.
- Mesures objectives prêtes mais non lancées : axe-core et Lighthouse (scripts dans le dossier temporaire de session), grille RGAA, OWASP ASVS niveau 1.

## Ce qui reste (équipe)
- Valider puis appliquer en ligne les migrations 0026, 0027, 0028 (voir ci-dessous).
- Mentions légales : entité éditrice, adresse, SIREN, directeur de publication, contact.
- Activer la CI si besoin (Settings > Actions) ; protection de `main` (GitHub Pro pour un dépôt privé).

## Migrations à appliquer en ligne
- `20261207000026_consent_records.sql` : enregistrement daté des accords (CGU, consentement partenaire).
- `20261207000027_trust_lock.sql` et `20261207000028_trust_lock_2.sql` : retirent au client l'écriture sur les colonnes de confiance (niveau, type, statut partenaire, SIREN, canaux vérifiés, rôles, clés d'API, IBAN).

Commandes : `pnpm exec supabase db push --remote` (démo) puis `pnpm exec supabase db push --remote=xvvdrkumjafannuaamvq` (réel). Testées en local seulement.
