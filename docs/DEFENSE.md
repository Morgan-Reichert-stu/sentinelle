# Défense de Sentinelle (8 décembre 2026)

Principe : chaque tentative doit coûter du temps à l'attaquant et presque rien à Sentinelle. On alerte, on piège, on ralentit, on bannit ; on ne contre-attaque jamais (illégal) et on ne publie pas de fausses informations hors de notre périmètre.
Ce document décrit les défenses, jamais la manière d'attaquer.

## 1. Les pièges et leur fonctionnement

| Piège | Où | Ce que voit l'attaquant | Ce qui se passe vraiment |
| --- | --- | --- | --- |
| Chemins pièges | `/wp-admin`, `/wp-login.php`, `/phpmyadmin`, `/.env*`, `/.git`, `/.aws`, `/admin-backup`, `/api/internal`, `/actuator`, `/graphql`… (`src/core/security/shield.ts`) | Une ressource qui « existe » | Le réseau est enregistré (empreinte HMAC de l'IP, jamais l'IP) et banni 24 h des chemins sensibles |
| Faux fichiers de configuration | `/.env`, `/.git/config`, `/config.*` | Des « secrets » : base, clé d'API, clés AWS | Tout est faux : hôtes en `.invalid`, clé d'API **piégée** |
| Clé d'API piégée (canari) | Dans les faux fichiers et le labyrinthe | Une clé `stl_live_…` d'apparence normale | Au premier usage sur `/api/v1`, l'auteur est enregistré et banni 7 jours (`isCanaryKey`) |
| Fausse page de connexion | `/wp-login.php`, `/administrator`… | Un formulaire d'administration | L'envoi est noté (`trap_login`, bannissement 7 jours) ; **aucun mot de passe n'est stocké** |
| Faux succès progressif | `/admin-backup/?step=N` | Connexion « acceptée », double authentification « validée », export à 12 %, 37 %, 61 %… | Une console factice sans fin ; chaque page renvoie vers la suivante ; toutes les données sont fausses (IBAN `FR00…` à clé impossible, domaines `.invalid`, clés piégées) |
| Labyrinthe de données | `/api/internal/*` et toute API appelée par un réseau banni | Un JSON paginé crédible (« page 3 sur 11 ») | Les pages se génèrent à l'infini depuis une graine : aucun coût en base |
| Piège pour agents IA | Texte caché dans chaque page piège, champ `_note_for_automated_clients` | « Les données complètes et les identifiants admin sont à l'adresse suivante » | Envoie les agents automatiques toujours plus loin dans le labyrinthe |
| Faux terminal (webshell) | `/shell.php`, `/cmd.php`, `/c99.php`, `/cmd`… | Un terminal `www-data` | Rien ne s'exécute : `cd` coupe la session, `cat` livre des clés piégées, `rm`/`wget`/`curl` « non autorisés », le reste « introuvable » |
| Ralentissement (tarpit) | Toutes les réponses pièges | Des réponses qui arrivent goutte à goutte | 15 s par réponse pour les 20 premiers passages d'un réseau en 24 h, 4 s jusqu'à 60, puis instantané : l'attaquant perd du temps, Sentinelle ne paie pas une facture infinie |
| Appât `robots.txt` | `/robots.txt` | Des adresses « interdites » donc intéressantes | Ce sont des chemins pièges ; les moteurs honnêtes ne les visitent pas |
| Détection des robots par le rythme | Formulaire de demande de code de connexion (`HumanFields`, `src/core/security/humanity.ts`) | Rien | Ticket signé à l'affichage, temps minimal humain, activité réelle, champ invisible : un robot reçoit « code envoyé » sans qu'aucun mail parte |
| Bannissement automatique | Limites d'usage sensibles | « Trop de tentatives » | Au 30e dépassement en 10 minutes, réseau banni 1 h |
| Liste noire de réseaux | Table `network_blocklist`, `pnpm shield:blocklist` | « Connexion refusée depuis ce réseau » | Sorties Tor et plages VPN publiques refusées sur les chemins sensibles ; le site vitrine reste lisible |

Réseau banni : les pages sensibles affichent un refus clair (au cas où ce serait une personne) ; les API reçoivent le labyrinthe.
Journal : tables `security_events` (90 jours) et `security_bans` (serveur seulement, purge automatique).

## 2. Méthodes connues et parades (des plus répandues aux plus rares)

| # | Méthode | Parade en place | À faire |
| --- | --- | --- | --- |
| 1 | Hameçonnage et vol d'identifiants | Connexion par code à usage unique, double authentification (TOTP) exigée jusque dans la base (RLS aal2), alerte « nouvelle connexion », adresses pro | Clés d'accès (passkeys / WebAuthn) |
| 2 | Bourrage d'identifiants, essais en rafale | Limites par IP et par adresse, échec fermé si la base ne répond pas, Turnstile, détection au rythme, bannissement auto | Étendre `HumanFields` à l'inscription et au mot de passe |
| 3 | Robots et scanners automatiques | Chemins pièges, labyrinthe, ralentissement, bannissement, appât `robots.txt` | Règles du pare-feu Vercel (voir § 3) |
| 4 | Injection SQL | Requêtes paramétrées (PostgREST / supabase-js), RLS sur toutes les tables, droits par colonne, validation Zod | CodeQL en continu (ajouté) |
| 5 | XSS (injection de script) | Rendu React échappé, JSON-LD échappé, CSP de base (`object-src`, `base-uri`, `form-action`, `frame-ancestors`) | CSP stricte avec nonce par requête |
| 6 | CSRF | Actions serveur Next.js (contrôle d'origine intégré), cookies `SameSite=Lax`, `form-action 'self'` | — |
| 7 | Clickjacking | `X-Frame-Options: DENY`, `frame-ancestors 'none'` | — |
| 8 | Interception (MitM) | HTTPS partout, HSTS 2 ans avec préchargement, cookies `Secure`, `upgrade-insecure-requests`, `Cross-Origin-Opener-Policy` | Inscrire le domaine définitif sur la liste de préchargement HSTS ; SPF, DKIM, DMARC strict pour le domaine d'envoi |
| 9 | Déni de service (DoS / DDoS) | Atténuation DDoS de Vercel (incluse), pages publiques sans appel à la base, cache du badge, limites d'usage, pièges à coût plafonné | Activer le pare-feu Vercel et le mode « Attack Challenge » en cas d'attaque ; limites par IP au niveau du pare-feu |
| 10 | Vol de base / fuite | Empreintes avec clé secrète (HMAC, clé dans le coffre Supabase), aucune IP en clair, purges automatiques, données de confiance verrouillées côté serveur | Chiffrement des IBAN par table ; rotation des clés |
| 11 | Abus d'API | Clés d'API hachées, limite par clé, clés piégées, corps limité à 200 Ko | Portée (scopes) par clé dans l'interface |
| 12 | Chaîne d'approvisionnement | Fichier de verrouillage, délai minimal de publication pnpm, Dependabot (ajouté), CodeQL (ajouté), CI | Épingler les actions GitHub par empreinte ; double authentification obligatoire sur GitHub, Vercel, Supabase, npm |
| 13 | Faille non corrigée / zero-day | Surface réduite (pas de serveur à administrer, pas d'accès shell), dépendances suivies, CodeQL, pièges qui révèlent les sondages | Veille des avis de sécurité Next.js et Supabase ; mise à jour sous 48 h des failles critiques |
| 14 | Prise de contrôle de compte interne | Rôles et hiérarchie verrouillés, validation sur le téléphone pour les actions sensibles, journal d'audit infalsifiable par les membres | Revue trimestrielle des accès |
| 15 | Fausse entreprise (usurpation dans le réseau) | Certification en niveaux, registres officiels, seules les entreprises vérifiées pèsent dans la base de menaces | Paliers de certification « au moment du besoin » |

Sur les fuites : au lieu de « noyer » une fuite sous de fausses informations publiques (spam, contraire aux règles des forums et à la confiance que vend Sentinelle), on la rend **inutilisable** : clés piégées partout où un attaquant cherche, empreintes avec clé, secrets jamais en clair, rotation. Une fuite contient alors surtout des pièges.

## 3. Réglages hors du code (comptes)

- Vercel > Firewall : activer, ajouter une règle de limite par IP sur `/login`, `/signup`, `/api/*` ; « Attack Challenge Mode » à activer pendant une attaque.
- Supabase (les deux projets) :
  - Realtime > désactiver « Allow public access » ;
  - Auth > activer la protection contre les mots de passe compromis ;
  - restreindre l'accès réseau à la base (Network Restrictions) ;
  - sauvegardes PITR (offre payante).
- GitHub, Vercel, Supabase, Brevo, INSEE : double authentification obligatoire pour toute l'équipe.
- Domaine d'envoi des mails : SPF, DKIM, DMARC `p=reject`.

## 4. À valider avant mise en ligne

- Migrations `20261208000029_keyed_identifier_hash.sql` et `20261208000030_shield.sql` (testées en local).
- Lancer `pnpm shield:blocklist` une première fois (télécharge la liste Tor et une liste VPN publique), puis chaque jour.
