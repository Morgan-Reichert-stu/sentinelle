# Sécurité des comptes et vérification des entreprises

Ce document décrit ce qui protège les comptes Sentinelle, ce qui est réel ou simulé, et ce qu'il reste à brancher pour ouvrir l'**instance réelle**.

## Deux instances, jamais mélangées

| | Instance de démonstration | Instance réelle |
|---|---|---|
| `DEMO_MODE` | `true` | absent |
| Données | entreprises fictives (`pnpm seed`) | aucune donnée fictive (le seed refuse de s'exécuter) |
| Bureau simulé `/demo`, visite `/visite` | ouverts | 404 |
| Connexion rapide (« demo », « banque »…) | active | inactive |
| Adresses `.test`, `.example`… | acceptées | refusées |
| Vérifications simulées (identité, SMS, courrier, banque) | simulées et étiquetées | indisponibles tant que le prestataire n'est pas branché |
| Bandeau « Version de démonstration » | sur la connexion et l'inscription | jamais |

Le site de l'instance réelle renvoie vers la visite de la démo via la variable `DEMO_URL`.

## Ce qui protège un compte

1. **Connexion** par code à 6 chiffres envoyé sur l'adresse **professionnelle** (10 minutes, dernier code seulement). Il y a aussi Google Workspace / Microsoft 365 (adresses personnelles refusées) et un mot de passe en option.
2. **CAPTCHA** Cloudflare Turnstile sur la demande de code, le mot de passe et l'inscription (`src/components/forms/captcha.tsx`, `src/core/security/turnstile.ts`). Il est actif dès que les clés sont définies.
3. **Limites d'usage** partagées en base (`rate_limits`, fonction `hit_rate_limit`). Elles s'appliquent par adresse IP et par compte visé : demande de code, vérification de code, mot de passe, inscription, recherche d'entreprise, contrôle au registre, demandes pour rejoindre un espace, recherches publiques, essai du site et double authentification. Les valeurs sont dans `src/core/security/rate-limit.ts`.
4. **Double authentification** (application d'authentification, TOTP, via Supabase Auth MFA). Réglages > Sécurité.
   - Elle est demandée à chaque connexion dès qu'elle est activée (proxy, `getSession` et actions de connexion).
   - Elle est **obligatoire pour les actions bancaires** des rôles dirigeant, administrateur, responsable et comptable, hors démo (`src/core/security/strong-auth.ts`, appelé par `consumeApproval`).
   - Un administrateur peut la réinitialiser pour un membre placé sous lui (téléphone perdu, Réglages > Équipe). Toutes les sessions du membre sont alors coupées.
5. **Appareils connectés** (`user_devices`). Chaque appareil est reconnu par un cookie aléatoire ; seule son empreinte est stockée, avec le réseau tronqué en /24.
   - Un mail « Nouvelle connexion » part à chaque nouvel appareil.
   - On peut déconnecter un appareil (sa session Supabase est supprimée) ou tous les appareils d'un coup.
   - Les jetons d'accès déjà émis restent valables au plus 1 h.
6. **Téléphone de confiance** associé par **QR code**, sans SMS (`/appareil/<jeton>`, 10 minutes, usage unique). Le téléphone doit être connecté au même compte. C'est lui qui valide les actions sensibles (code à 2 chiffres).
7. **Validation des actions sensibles** sur le téléphone (publier un RIB, déclarer un IBAN, créer une clé d'API) et **journal d'audit** de chaque étape.

## Vérification des entreprises et des personnes

| Preuve | Source | État |
|---|---|---|
| Entreprise existante, active, non radiée | API Recherche d'entreprises, BODACC | réel |
| TVA | VIES | réel (souvent indisponible : jamais inventé) |
| Personne habilitée : représentant légal | dirigeants du RNE, comparés en direct | réel |
| Personne habilitée : mandat | dirigeant vérifié au RNE, puis délégation validée par lui (mail avec lien à usage unique, adresse sur le domaine de l'entreprise) | réel |
| Adresse mail | code à 6 chiffres + âge du domaine (RDAP) | réel |
| Lien avec l'entreprise : courrier au siège | code par lettre à l'adresse du registre | **à brancher** : `src/core/providers/postal.ts` (simulé en démo) |
| Identité de la personne | prestataire de vérification d'identité à distance certifié par l'ANSSI, ou attestation du cabinet ou de la banque | prestataire **à brancher** (simulé en démo) ; attestation : réel |
| Titulaire de l'IBAN | connexion bancaire DSP2 via un agrégateur agréé, comparée à la raison sociale | **à brancher** : `src/core/providers/bank-account.ts` (comparaison des noms déjà réelle) ; attestation bancaire : réel |
| Domaine | preuve DNS (TXT) | réel |

## Mettre en service l'instance réelle

**État au 7 décembre 2026** : instance ouverte sur https://sentinelle-reel.vercel.app (Supabase `sentinelle-reel`, Vercel `sentinelle-reel`), migrations appliquées, mails par le SMTP Brevo. Restent à faire : nom de domaine (l'expéditeur actuel est une adresse Gmail, refusée par DMARC chez beaucoup de messageries), clés Turnstile, fournisseurs Google / Microsoft / ProConnect dans Supabase Auth, prestataires ci-dessous.

### 1. Projets
- Un projet Supabase et un projet Vercel **dédiés**, distincts de la démo.
- Appliquer toutes les migrations : `pnpm exec supabase db push --remote=<réf>`.
- Ne jamais lancer `pnpm seed` sur ce projet (il refuse de toute façon sans `DEMO_MODE`).

### 2. Variables d'environnement (Vercel, instance réelle)
| Variable | Valeur |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | projet réel |
| `DEMO_MODE` | ne pas définir |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | widget Turnstile créé dans le tableau de bord Cloudflare, limité au domaine |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` (ou `BREVO_API_KEY`), `MAIL_FROM` | SMTP Brevo (`smtp-relay.brevo.com`, 587), expéditeur vérifié dans Brevo, idéalement sur notre domaine (ex. `securite@<domaine>`). Désactiver le blocage par IP dans Brevo (Vercel n'a pas d'IP fixe). |
| `APP_URL` | adresse publique de l'instance |
| `DEMO_URL` | adresse de l'instance de démonstration (lien « Voir la démo ») |

### 3. Mails sur notre domaine
1. Acheter le nom de domaine.
2. Dans Brevo, ajouter le domaine et publier les enregistrements **SPF**, **DKIM** et **DMARC** demandés. Pour DMARC, commencer par `p=quarantine`, puis passer à `p=reject`.
3. Supabase > Authentication > SMTP : renseigner le SMTP Brevo et le même expéditeur. Les codes de connexion partent alors de notre domaine.
4. Supabase > Authentication > Rate limits : relever la limite d'envoi de mails selon le volume attendu.

### 4. Supabase Auth (tableau de bord du projet réel)
- MFA > TOTP : activé (inscription et vérification).
- Sessions : durée maximale et déconnexion après inactivité selon la politique choisie.
- Mots de passe : 12 caractères minimum, protection contre les mots de passe divulgués (offre payante).
- URL du site et URL de redirection : l'adresse publique uniquement.

### 5. Prestataires à contractualiser
| Besoin | Type de prestataire | Fichier à compléter |
|---|---|---|
| Courrier au siège | envoi de lettres par API (Maileva / La Poste, Merci Facteur…) | `src/core/providers/postal.ts` |
| Titulaire de l'IBAN | agrégateur bancaire agréé DSP2 (information sur les comptes) | `src/core/providers/bank-account.ts` |

V1 : l'identité de la personne et le lien avec l'entreprise sont attestés par le partenaire agréé qui inscrit l'entreprise (banque, cabinet, assureur) ; aucune vérification d'identité à distance n'est prévue pour la V1. FranceConnect+ demande une habilitation de plusieurs semaines : prévu après la V1.

## Développement local
- Les mails de sécurité arrivent dans Mailpit (http://localhost:54324), comme les codes.
- Sans clés Turnstile, le CAPTCHA n'est pas affiché. Clés de test Cloudflare (toujours valides) : site `1x00000000000000000000AA`, secret `1x0000000000000000000000000000000AA`.
- TOTP est activé dans `supabase/config.jsonc`. Après un changement de configuration : `pnpm exec supabase stop && pnpm exec supabase start`.
