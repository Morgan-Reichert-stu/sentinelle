
> **IA / nouveaux arrivants : lire d'abord `docs/CODEMAP.md`** (carte du code, commandes, recettes, règles) — évite de parcourir tout le dépôt.

Je suis a un hackaton vibe coding. 
Je travail sur la thématique de la cyber sécurité pour les TPE & PME. 

Tu va faire le travail d'architecte logiciel & de développeur full stack. 

Nos contraintes sont : 

Deadline dans 32h. 

Nous devrons donc avoir un MVP utilisable, qui répond aux normes, qui est impressionant et pensé pour les utilisateurs. 

Nous travaillons en équipe sur notion & discord. 


Nous avons besoin d'une arboressence propre. 
D'un mvp safe, documenté et fonctionel.
---

## V1 (depuis le 7 décembre 2026)
La démo du hackathon (bureau simulé, visite guidée, comptes et données fictifs, connecteurs de démo, vérifications simulées, drapeau `DEMO_MODE`) a été **retirée de `main`**. Elle est archivée dans la branche `archive/demo-hackathon` (tag `demo-hackathon-final`). `main` ne contient que ce qui fonctionne réellement : une fonctionnalité sans implémentation réelle n'apparaît pas dans l'interface (elle peut figurer « en construction » sur le site public).


## Décisions produit (mises à jour le 5 décembre 2026)

**Ce qu'on présente :** **le registre de confiance des entreprises**, avec une protection avancée contre la fraude et l'hameçonnage. Pas un ERP.
> Sentinelle : chaque entreprise y a une identité vérifiée ; ses partenaires la retrouvent, la vérifient, et sont protégés des usurpations.

Évolution : d'abord pensé comme « couche de cybersécurité », Sentinelle devient un **agrégateur d'entreprises** (identités certifiées, annuaire, réseau de partenaires) qui offre en plus des services poussés anti-fraude et anti-hameçonnage.

- **Les piliers :**
  1. **Identité d'entreprise de confiance** : page certifiée (niveaux 1 à 4), annuaire, badge public, changements certifiés.
  2. **Protection** : analyse des mails, IBAN et paiements, double vérification entre entreprises, surveillance des domaines sosies.
  3. **Base de menaces** : listes noires et signalements agrégés (réseau + sources publiques), consultables en console et par API.
  4. **Formation des équipes** : micro-formations tirées des vrais cas de l'entreprise.
- **Cible :** la fraude humaine (faux changement de RIB, fraude au président, usurpation, hameçonnage) dans les TPE et PME.
- **Différenciation :** on juge une *situation* entière (mail + IBAN + agenda + habitudes + réseau) ET on fait confirmer par le vrai partenaire ; chaque membre protège les autres (effet réseau).
- **Principe :** on **alerte, on ne bloque pas**. Zéro friction, une explication claire, l'action à faire.
- **Modèle (décidé le 7 décembre 2026) :** l'entreprise (TPE/PME) ne paie **jamais**, protection comprise. Ses partenaires l'équipent et financent : banque (certifie à l'ouverture du compte pro), expert-comptable (équipe son portefeuille), assureur (finance pour réduire les sinistres). Offres partenaires sur devis.
- **Site public (décidé le 7 décembre 2026) :** aucune donnée fictive ni exemple de la démo (noms, domaines, IBAN, captures) ; on ne présente que ce qui existe ou est en construction (pas de logo d'outil non intégré, pas de partenaire sans accord).
- **Distribution (décidé le 5 décembre 2026) :** porte d'entrée du réseau = **experts-comptables, assureurs et banques**. La banque certifie l'entreprise dès l'ouverture du compte pro (elle a déjà vérifié SIREN, dirigeant et IBAN : niveau 3-4 immédiat). La TPE est gratuite ; l'expert-comptable équipe son portefeuille de clients (et les relie entre eux : amorçage de l'effet réseau), l'assureur finance pour réduire les sinistres de fraude. Concurrents à citer : Sis ID et Trustpair (grands comptes, sur devis), vérification du bénéficiaire par les banques (nom + IBAN seulement).
- **Hors périmètre de la V1 :** configuration des pages, rôles personnalisés, facturation complète.

## Feuille de route validée (prochaines fonctionnalités)
1. **Annuaire des entreprises vérifiées** : recherche par nom / SIREN / domaine, fiche publique et niveau de certification.
2. **Bandeau « Expéditeur certifié »** dans la messagerie pour les mails des membres du réseau (rassurer, pas seulement alerter).
3. **Surveillance des domaines sosies** : alerte dans « À traiter » quand un domaine imitant le sien apparaît.
4. **Changements de RIB certifiés et diffusés** à tous les clients reliés.
5. **Base de menaces** : recherche (domaine, mail, IBAN, téléphone, lien), statuts gradués « signalé » / « confirmé », preuves conservées, **procédure de contestation et de retrait** (risque de diffamation + droits RGPD), jamais de liste publique en clair.
6. **Mini-formations** : « cas de la semaine » tiré d'une vraie alerte (indices + quiz de 3 questions), parcours par rôle, formation au bon moment après une alerte, suivi d'équipe, ton bienveillant (jamais de culpabilisation).

## Repères techniques
- Connexion : par **code à 6 chiffres** envoyé par mail ou par **mot de passe** ; adresses personnelles (Gmail…) **acceptées** depuis le 8 décembre 2026. Erreurs d'envoi affichées (jamais avalées). Limite Supabase : 100 mails/heure (`auth.rate_limit.email_sent` ; la valeur par défaut de 2 bloquait tout). En local, les mails arrivent dans Mailpit (http://localhost:54324). Modèle : `supabase/templates/magic_link.html`.
- **Trois parcours séparés** (`src/core/auth/home.ts`) : entreprise `/login` → `/` ; partenaire `/login/partenaire` → `/portefeuille` ; équipe Sentinelle `/login/equipe` → `/admin` (double authentification activée sur `/admin-activation`, membres ajoutés par `pnpm staff:add`). Quelle que soit la porte, chacun arrive chez lui ; un membre de l'équipe sans entreprise ne voit jamais « aucune entreprise ».
- Google / Microsoft : boutons affichés seulement si le fournisseur est activé dans Supabase Auth (identifiants OAuth à créer chez Google Cloud et Microsoft Entra, URL de retour `https://<ref>.supabase.co/auth/v1/callback`).
- **Inscription (V1, décidé le 8 décembre 2026) : une entreprise ne s'inscrit plus seule.** Elle est inscrite par un partenaire de confiance agréé (banque, cabinet d'expertise comptable, assureur ou courtier), dont l'attestation remplace les autres preuves d'identité. `/signup` = « Mon entreprise veut être protégée » : explication (lien reçu de son partenaire) + liste d'attente (table `waitlist_requests`, 12 mois). Niveau de l'entreprise = attestation du partenaire + preuve DNS du domaine. Publier un RIB certifié ou déclarer un IBAN exige l'identité attestée (`src/core/account/verified.ts`). Le téléphone de confiance (QR code) s'associe dans Réglages > Sécurité. Plus de délégation ni de `/inscription/verification`.
- Règles (`/rules`) : niveau de vigilance par entreprise (Détendu 55 / Équilibré 40 / Strict 25, colonne `organizations.alert_threshold`), exemples concrets, déclenchements du mois, activation par règle ; formule et poids dans « Détails techniques ».
- Base de données (technique, sécurité, RGPD, limites avant production) : `docs/DATABASE.md` (en anglais).
- Démarrage : `pnpm db:start`, `pnpm db:reset`, `pnpm dev` (base vide : candidater comme partenaire par `/signup/partenaire`, l'agréer dans `/admin/partenaires`, puis inscrire un client depuis `/portefeuille`).
- Principe IA : **les outils observent, les règles jugent, le LLM explique.** Le score est déterministe (`src/ai/scoring.ts`) ; le LLM ne peut ni le baisser ni décider seul.
- Les modules communiquent par le bus d'événements (`src/core/events`), jamais en s'appelant directement.

## Structure de l'application (depuis le 5 décembre 2026)
- **Console Sentinelle** (`src/app/(app)`) = le vrai produit, 6 entrées : **Accueil** (état de protection, score de résilience, prochaines actions), **À traiter** (boîte unique : alertes, demandes, usurpations, domaines sosies, changements de RIB certifiés, tâches), **Partenaires** (carnet des tiers + statut réseau : certifiés / à inviter / invitations en cours, couverture fournisseurs), **Protection** (base de menaces, domaines surveillés, formations), **Mon entreprise** (uniquement mon identité : page certifiée, certification, changements de RIB, clients qui me font confiance), **Réglages** (connecteurs, API et intégrations, import, règles). Recherche ⌘K dans la barre du haut.
- Ne jamais imiter une marque réelle.

## Réseau Sentinelle (double vérification entre entreprises)
- Console `/reseau` : vue d'ensemble (partenaires, couverture, invitations, notifications), **Demandes reçues** (le partenaire confirme ou dément), **Certification** en 4 étapes (SIREN au registre → domaine par enregistrement DNS TXT → IBAN attesté par la banque partenaire → dirigeant au RNE + identité attestée par un partenaire), **Ma page entreprise**.
- Invitation : depuis la fiche du tiers dans **Partenaires** (`/partenaires?id=<tiers>&invite=1` ; l'ancien `/reseau?invite=` redirige) → mail d'invitation (`src/core/network/invitation-mail.ts`, le lien reste aussi affiché) → lien `/rejoindre/<jeton>` (public) → inscription pré-remplie → certification.
- Depuis une alerte (détail d'alerte, barre mobile) : bouton « Demander confirmation à <partenaire> ». Tiers hors réseau avec un contact de confiance : lien à usage unique envoyé **par mail** (`/confirmer/<jeton>`, 48 h). Réponse « Ce n'est pas nous » ⇒ fraude confirmée + signalement + alerte d'usurpation chez le partenaire ; « C'est bien nous » ⇒ alerte close + Sentinelle apprend (domaine / IBAN de confiance).
- Outil d'enquête `check_network` : domaine / IBAN certifiés ou non par le partenaire.
- Niveau 1 : SIREN au registre + lien prouvé (attestation du partenaire qui a inscrit l'entreprise ; anciens comptes : délégation du dirigeant, ou nom au RNE + identité attestée) ; niveau 2 : domaine ; niveau 3 : IBAN ; niveau 4 : dirigeant vérifié (`src/core/network/registry.ts`, `trust-rules.ts`).

## Interconnexion (CRM, ERP, compta…)
- Cadre de connecteurs : `src/core/integrations/` — contrat `Connector` (`toPivot`), modèle pivot validé par Zod, ingestion idempotente avec rapprochement des tiers (identifiant externe > SIREN > TVA > IBAN > domaine > nom), tables `integrations` et `external_refs`.
- API publique (clé `Authorization: Bearer stl_live_…`, créée dans Réglages > API et intégrations) :
  `POST /api/v1/events` (format pivot), `POST /api/v1/webhooks/{connecteur}` (format de l'outil), `POST /api/v1/checks` (vérification instantanée d'un IBAN / mail).
- Aucun connecteur propre à un outil n'est enregistré pour l'instant (`src/core/integrations/registry.ts`) : les outils envoient le format pivot sur `/api/v1/events`.

## Protection (base de menaces, domaines sosies, formations, RIB certifiés)
- `/protection` : recherche dans la base de menaces (statuts « signalé » / « confirmé », signalement, **contestation**) ; jamais de liste en clair ni d'identité de qui a signalé.
- `/protection/domaines` : variantes du domaine de l'entreprise, repérées dans les mails reçus et par résolution DNS (60 variantes au plus, `src/core/protection/lookalike.ts`).
- `/protection/formations` : cas de la semaine tiré de la dernière alerte, 4 modules avec quiz, suivi d'équipe sans classement des erreurs.
- Changement de RIB certifié : Mon entreprise > Certification > étape 3 (identité vérifiée, validation sur le téléphone, attestation sur l'honneur) → diffusé aux clients reliés → « Mettre à jour ma fiche fournisseur » dans À traiter.
- Score de résilience : `src/core/resilience.ts` (certification 25, fournisseurs certifiés 25, alertes traitées 20, formation 15, domaines 15).

## Équipe et logiciel RH
- `/settings/equipe` (permission `team.manage`) : membres (rôle, responsable, plafond de validation, source Manuel / Logiciel RH, désactivation), organigramme, absences et déplacements (utilisés par la détection de fraude au président), **destinataires des alertes** par catégorie (table `alert_routes`, aucun choix = personne concernée + dirigeants/admins). À la création d'une alerte : catégorie déduite des règles, destinataires enregistrés dans `alert_recipients`, absents remplacés par leur responsable (`src/core/team/alert-routing.ts`). Filtre « Pour moi » et pastille « Pour vous » dans À traiter ; `pnpm alerts:route` route les alertes ouvertes plus anciennes.
- Garde-fous : pas de modification de son propre rôle, on ne modifie que les membres placés sous soi, pas d'attribution d'un rôle ≥ au sien (sauf dirigeant), pas de boucle hiérarchique, jamais sans dirigeant actif.
- Logiciel RH : arrivées, mises à jour, départs (accès coupé + notification), congés et déplacements arrivent par l'API au format pivot `employee` / `absence` (`POST /api/v1/events`). Rejouable sans doublon. Pas encore de connecteur direct.
- Indicateurs : `/protection/indicateurs` (base de menaces + protection de l'entreprise, calculés en base, `src/core/protection/kpi.ts`).

## Badge « Entreprise vérifiée » (à poser sur son site)
- Code à coller : `<div data-sentinelle-badge="<slug>"></div><script src="<app>/badge.js" async></script>` — donné dans Mon entreprise > Badge pour mon site (`/reseau/badge`), dès le Niveau 2 (un domaine prouvé).
- `GET /badge.js` (script, Shadow DOM) → `GET /api/badge/<slug>` : le serveur juge d'après l'origine envoyée par le navigateur (Origin/Referer) ; vert sur un domaine certifié (sous-domaines compris), rouge « Badge non valide sur ce site » ailleurs. Logique : `src/core/badge/badge.ts`.
- Un clic ouvre la fiche officielle publique `/v/<slug>` (sans connexion, aucune donnée sensible) qui alerte si l'on vient d'un site non officiel.
- Aperçu (statique) du badge vert et du badge rouge dans `/reseau/badge`.
- Limites assumées : une simple image copiée n'interroge pas Sentinelle (d'où « cliquez sur le badge ») ; un site qui supprime l'en-tête Referer obtient sur la fiche un message neutre (« vérifiez l'adresse »), jamais une validation.

## Annuaire des entreprises (base Sirene)
- `pnpm directory:import [--dep 69,38] [--pages 20] [--category PME,ETI]` : import depuis l'API publique « Recherche d'entreprises » (recherche-entreprises.api.gouv.fr, sans clé, ≤ 4 req/s). Table `directory_companies` (migration 0011). Le filtre département porte sur les établissements : le siège peut être ailleurs.
- Minimisation : personnes morales uniquement, unités diffusibles et actives, aucun dirigeant stocké.
- `/annuaire` (bouton « Ajouter » de Partenaires, ⌘K) : recherche par nom, SIREN ou domaine certifié ; membres du réseau en premier (niveau), sinon « Non revendiquée » ; « Ajouter » crée la fiche partenaire pré-remplie.
- Inscription et certification consultent `src/core/directory/directory.ts` (Sirene de l'INSEE, puis Recherche d'entreprises, puis l'annuaire importé). Production : fichier stock Sirene (data.gouv.fr) + mises à jour quotidiennes, dirigeants vérifiés en direct au RNE.

## Espace partenaire (cabinets, assureurs, banques) — seule voie d'inscription des entreprises (V1)
- **Candidature** : `/signup/partenaire` (SIREN de l'organisme, type, n° Ordre / ORIAS / REGAFI, contact, adresse pro prouvée par code à 6 chiffres, accord) → organisation créée avec `partner_status = 'pending'` ; `/portefeuille` affiche « En cours de vérification par l'équipe Sentinelle », aucune inscription de client avant l'agrément. Logique : `src/core/partners/enrolment.ts`.
- **Agrément à la main** : console `/admin/partenaires` (droit `partners.review`, niveau admin) : liens vers les registres officiels (annuaire de l'Ordre, ORIAS, REGAFI, sans lecture automatique), « Approuver » (code TOTP frais), « Refuser (motif) », « Demander une information » (le partenaire répond dans `/portefeuille`). Journal de l'équipe + mail au partenaire (`src/core/staff/partners.ts`). Liste d'attente : `/admin/liste-attente` (droit `waitlist.read`), regroupée par partenaire déclaré, export CSV journalisé.
- **Inscription d'un client** (`/portefeuille`, partenaire agréé) : SIREN (registre), adresse pro du dirigeant, cases « identité du dirigeant vérifiée » et « l'entreprise est notre cliente » (obligatoires), banque : « IBAN du compte professionnel » + IBAN. L'entreprise est créée avec l'attestation (invisible, niveau 0, sans page publique tant que le client n'a pas activé) ; lien `/rejoindre/client/<jeton>` (30 jours, renvoyable) envoyé par mail.
- **Activation par le client en 3 gestes (depuis le 8 décembre 2026)** : 1) un clic sur le lien `/rejoindre/client/<jeton>` (envoyé uniquement à l'adresse attestée, usage unique) ; 2) écran « C'est bien vous ? » pré-rempli, une case d'accord (conditions + accès du partenaire, `consent_records`) et « Oui, c'est nous » — pour un **nouveau** compte le lien suffit à ouvrir la session (`src/core/partners/quick-activation.ts` : lien magique généré côté serveur), un compte déjà existant ou protégé repasse par le code à 6 chiffres ; « Une information est fausse ? » prévient le partenaire ; 3) `/bienvenue` : « Vous êtes protégé », fournisseurs surveillés, domaine, **clé d'accès** (empreinte / visage, `supabase.auth.registerPasskey`, repli vers la double authentification). Le partenaire voit « Invité · pas encore activé » / « Actif ».
- **FEC joint par le partenaire** (facultatif, `/portefeuille`) : lu dans son navigateur (`src/lib/fec.ts`), seuls les noms et comptes auxiliaires des fournisseurs sont transmis (`partner_portfolios.supplier_seed`, migration 0038), importés à l'activation puis effacés. Le FEC ne contient pas d'IBAN.
- **Preuve de domaine sans DNS** (`src/core/network/domain-proof.ts`) : 1) titulaire officiel du .fr (annuaire AFNIC) = entreprise attestée → certifié d'office à l'activation (seulement le domaine de l'adresse attestée ; l'AFNIC ne vérifie pas les titulaires) ; 2) lien envoyé à admin@ / postmaster@ / webmaster@ / hostmaster@, confirmé par un bouton sur `/domaine/confirmer/<jeton>` (48 h) ; 3) enregistrement DNS TXT ; 4) « Demander de l'aide à mon cabinet ». Garde-fous habituels : 90 jours, sosie, déjà certifié. À venir avec un domaine d'envoi Sentinelle : preuve par un mail signé (DKIM).
- Accueil de la console : une seule « prochaine étape » à la fois (fournisseurs, collègue, badge), jamais bloquante.
- Clés d'accès : activées dans `supabase/config.jsonc` (`passkey`, `webauthn` avec `rp_id` = localhost) ; en production, `rp_id` et `rp_origins` = le domaine du site, poussés par `supabase config push` (à faire valider).
- Client déjà inscrit → demande dans « À traiter » (ce qu'il verra / ne verra jamais), acceptation ou refus, retrait d'accès dans Mon entreprise.
- Le partenaire ne voit que des agrégats (niveau, score de résilience, nombre d'alertes et gravité, liens entre ses clients), jamais mails, IBAN ni montants (`src/core/partners/portfolio.ts`). Graphe du réseau entre ses clients.

## Application installable (PWA)
- `src/app/manifest.ts` (plein écran, couleurs, raccourcis À traiter / Vérifier / Annuaire), icônes `public/icons/` (générées par `scripts/make-icons.ts`), service worker `public/sw.js` (production seulement ; pages et données jamais en cache, page `public/offline.html` hors ligne).
- Mobile : barre d'onglets en bas (`src/components/layout/mobile-tab-bar.tsx`), zones sûres des encoches respectées.

## Mise en ligne
- **Code** : dépôt privé GitHub `Morgan-Reichert-stu/sentinelle`, branche `main` (la branche locale `sentinelle-mvp` suit `origin/main`). Après chaque commit : `git push origin sentinelle-mvp:main`. Chaque session ne committe que ses propres fichiers.
- **Instance réelle** : https://sentinelle-reel.vercel.app (projet Vercel `sentinelle-reel`), base Supabase `sentinelle-reel` (réf. `xvvdrkumjafannuaamvq`, aucune donnée fictive). Variables et mot de passe de la base dans `.env.reel.local` (non versionné). Déployer : `VERCEL_ORG_ID=team_hAro1VQZfWWXRP4Y5Pw1h2jf VERCEL_PROJECT_ID=prj_hzNELGOxn44ADNT6G6PfL8Ny5EYL npx vercel@68.6.0 deploy --prod --yes` (depuis le 8 décembre 2026, le dossier local `.vercel` est relié à `sentinelle-reel` : les variables restent recommandées par sécurité ; ne jamais déployer `main` sur l'ancienne démo). Les variables Supabase de Vercel doivent être celles de `.env.reel.local` (une clé de l'ancienne démo y avait été mise : « Invalid API key », plus aucune connexion possible). Migrations : `pnpm exec supabase db push --remote=xvvdrkumjafannuaamvq`. Mails par le SMTP Brevo (expéditeur Gmail provisoire : prévoir un domaine). Auth configurée depuis une copie de `supabase/config.jsonc` (URL du site, SMTP) via `supabase config push --workdir … --remote=…`.
- **Base de développement** : projet Supabase `sentinelle-dev` (réf. `fqnjlomktphrkcjacxue`, organisation « epitech »), **en pause depuis le 7 décembre 2026** (limite de 2 projets gratuits : développer sur la base locale), pour développer sans toucher la production. Clés dans `.env.dev.local` (non versionné) ; migrations : `pnpm exec supabase db push --remote=fqnjlomktphrkcjacxue`.
- **Ancienne instance de démo du hackathon** : https://sentinelle-weld.vercel.app (compte Vercel personnel, projet `sentinelle`, base Supabase `sentinelle`, réf. `mcycdvqigknsczacgvdl`). Son code est dans la branche `archive/demo-hackathon` : ne plus y déployer `main`. Variables de l'instance réelle : URL et clé publique Supabase, `SUPABASE_SERVICE_ROLE_KEY`, `ENABLE_RDAP` (pas de clé Anthropic en ligne : texte de secours pour les explications). `.vercelignore` exclut les secrets locaux.

## Facture électronique (réforme : réception obligatoire depuis le 1er sept. 2026, émission PME/TPE au 1er sept. 2027)
- Positionnement : Sentinelle **n'est pas** une plateforme agréée et ne transporte pas les factures. Il reçoit une copie des données (norme EN 16931) et vérifie qu'on paiera la bonne personne : « les plateformes garantissent qu'une facture est valide, Sentinelle qu'elle est légitime ». Canal de distribution possible : intégration en marque blanche par les plateformes agréées.
- Modèle pivot `invoice` + `ingestInvoice` (migration 0015 : `invoices.payment_iban`, `source = 'einvoice'`, `platform`, `einvoice_format`) → événement `invoice.received` → analyse (IBAN comparé à l'IBAN **certifié** du fournisseur, pays, habitudes de montant, réseau) → alerte routée (catégorie faux RIB).
- Réception par l'API au format pivot `invoice` (`POST /api/v1/events`) ; pas encore de connecteur direct avec une plateforme agréée. Module de formation « Facture électronique : les arnaques à connaître ».

## Slogan
- Slogan (depuis le 7 décembre 2026) : « Ne payez plus jamais un escroc. » Sous-titre : « Faux RIB, faux patron, faux fournisseur : Sentinelle les repère avant le virement. Conçu en France pour les TPE et PME. » Dire « conçu en France », jamais « hébergé en France » (Vercel aux États-Unis, Supabase à Francfort).

## Validation des actions sensibles sur le téléphone
- Principe (« number matching ») : l'ordinateur affiche un **code à 2 chiffres** ; la personne le **saisit** sur son téléphone déjà connecté (un simple « Accepter » ne suffit pas). 2 minutes, 3 essais, usage unique, liée à la valeur validée (empreinte de l'IBAN, du nom de clé). « Ce n'est pas moi » refuse et trace dans le journal d'audit.
- Actions protégées : publier un RIB certifié, déclarer un IBAN, créer une clé d'API (`src/core/auth/approval-actions.ts` pour en ajouter). Côté serveur : `consumeApproval()` (`src/core/auth/approvals.ts`) au début de l'action ; côté formulaire : `<ActionForm approval="…">` ou `useApprovalGate()`.
- Table `action_approvals` (migration 0016, sans politique RLS : serveur seulement, le code n'est jamais envoyé au téléphone). Canal Realtime `approvals:user:<id>` (ne transporte que des signaux ; production : canal privé).
- Téléphone : la demande s'affiche sur tout autre appareil connecté au même compte ; écran `/valider`. La réponse doit venir du téléphone de confiance, jamais de l'appareil qui a fait la demande.

## API publiques (autocomplétion, correction, signaux)
- Recherches côté serveur dans `src/core/lookups/` (cache mémoire, délai court : une API lente ne bloque jamais) ; route publique limitée `GET /api/lookup/{company|address|vat}?q=` (40 req/min/IP, utilisée par l'inscription).
  - **Entreprise** : annuaire importé → API « Recherche d'entreprises » (sans clé). Aucun dirigeant renvoyé.
  - **Adresse** : Base Adresse Nationale via la Géoplateforme IGN (`data.geopf.fr/geocodage`, sans clé).
  - **TVA** : calculée depuis le SIREN, vérifiée au registre européen **VIES** (souvent saturé : « indisponible » affiché, jamais inventé).
  - **Âge du domaine** : RDAP (`rdap.nic.fr` pour les .fr, `rdap.org` sinon) .
  - **Annonces légales** : BODACC (open data DILA) → procédure collective, radiation, modification récente.
- Aides de saisie sans réseau (`src/lib/smart-fields.ts`) : IBAN (blocs de 4, pays, clé, correction d'une inversion), téléphone (plan ARCEP : mobile, fixe, box, **surtaxé**), faute de frappe dans le mail. Composants `src/components/forms/` (`Autocomplete`, `IbanInput`, `PhoneInput`, `AddressInput`, `EmailTypoHint`).
- Branché sur : inscription (entreprise par nom ou SIREN, TVA + VIES, adresse si hors registre, mail), connexion (mail), certification (IBAN), portefeuille (IBAN), fiche partenaire (« Registres officiels » : SIREN, TVA, BODACC + bandeau si procédure).
- Analyse : outil `check_legal_notices` + règles `counterparty.insolvency` (30), `counterparty.struck_off` (45), `counterparty.recent_change` (15) ; `check_domain` utilise RDAP. L'écran Vérifier affiche l'âge du domaine et les annonces légales du tiers.

## Vérifications d'identité renforcées (migration 0018)
- **Dirigeant** (certification, étape 4) : le nom déclaré est comparé **en direct** aux dirigeants du Registre national des entreprises (RNE), exposés sans clé par l'API Recherche d'entreprises (`src/core/lookups/representatives.ts`). Rien d'autre que le résultat n'est gardé. Puis l'identité de la personne est prouvée par l'attestation du cabinet ou de la banque partenaire (`src/components/network/identity-methods.tsx`).
- Retirés en V1 faute d'implémentation réelle (à rebrancher plus tard) : identité numérique / pièce + selfie, changement de carte SIM, attestation URSSAF, code SMS, code par courrier au siège, titulaire de l'IBAN par connexion bancaire.
- Mention « Made in France » (`src/components/made-in-france.tsx`) : connexion, barre latérale, menu « Plus » sur mobile.

## Agent IA et assistant (repris de la branche `master` de l'équipe, sans son interface)
- **Repris** : la charte et les rôles des agents (`src/ai/prompts`), la boucle d'agent Claude (`src/ai/core/agent-loop.ts`), les compétences **en lecture seule** (`src/ai/skills` : vérifier un identifiant, alertes ouvertes, détail d'une alerte, niveau de protection, trouver une page, fiche du guide), l'assistant par règles (`src/core/assistant`). **Non repris** : pool d'agents par événement, téléphonie, WhatsApp, Gmail, pièges, administration, scène 3D, interface.
- **Entraînement à la demande** (jamais en continu) : Réglages > Règles > « Entraîner sur nos données » (`src/ai/training/train.ts`). Apprend des alertes confirmées fraude / légitimes / écartées et des analyses sous le seuil (180 jours), calcule la fiabilité de chaque règle et propose : renforcer, alléger, mettre en pause une règle, ajuster le seuil (sans jamais laisser passer une fraude connue). Claude, s'il y a une clé, ne voit que des compteurs et explique ; il ne change aucun chiffre. Une personne avec `rules.manage` applique ou refuse. Tables `agent_trainings`, `rule_suggestions` (migration 0022).
- **Assistant in-app** (bulle « Assistant » en bas à droite de la console, `src/components/assistant`) : répond, vérifie un IBAN / mail / numéro / site, dit ce qui attend, explique une arnaque, propose les bonnes pages et ouvre une page quand on le lui demande (« ouvre les partenaires »). Liste fermée de pages (`src/core/assistant/pages.ts`). Sans clé Anthropic (cas de la production) : réponses par règles.

## Sécurité des comptes (V1)
- Détail et mise en service de l'instance réelle : `docs/SECURITE-COMPTES.md` (rédigé avant la V1 : les passages sur la démo y sont caducs).
- Les anciennes adresses de la démo (`/demo`, `/visite`, `/v2`) répondent 404.
- **CAPTCHA Turnstile** (`NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`) et **limites d'usage** en base (`rate_limits`, `src/core/security/rate-limit.ts`) sur connexion, inscription et recherches publiques.
- **Double authentification TOTP** (Réglages > Sécurité, `/settings/securite`) : demandée à chaque connexion une fois activée (`/login/2fa`) ; obligatoire pour les actions bancaires des rôles owner/admin/manager/accountant ; réinitialisable par un administrateur (Équipe).
- **Appareils** (`user_devices`) : mail « Nouvelle connexion » (Brevo en production, Mailpit en local), déconnexion d'un appareil ou de tous.
- **Téléphone de confiance par QR code** (`/appareil/<jeton>`).
- Migration 0024 (`account_security`). Local : si `supabase start` réclame une image PostgREST introuvable, c'est `supabase/.temp/rest-version` (version du projet lié) : la remplacer le temps du démarrage par une version présente localement.

## Console d'équipe (/admin, depuis le 8 décembre 2026)
- Neuf espaces (`src/app/(staff)/admin/_ui/modules.ts`) : Accueil, Réseau, Assistance, Modération, Communauté, Activité, Conformité, Exploitation, Administration. Coque `_ui/shell.tsx` (en-tête, navigation à menus déroulants, menu latéral par espace, fil d'Ariane, bouton « Agir »), briques `_ui/ui.tsx`.
- Droits : 48 droits en 8 domaines (`src/core/staff/permissions.ts`, page `/admin/droits`), quatre niveaux support < moderator < admin < superadmin.
- Suivi d'activité anonyme : compteurs par jour (`site_activity`, migration 0033, `src/core/activity/`), page `/admin/activite`.
- Assistance : tickets (`support_tickets`, 0034, `src/core/support/tickets.ts`), réponses types, permanences visibles des clients (`support_on_duty()`), `/support` côté client, `/site/contact` public ; le bouton « Signaler un bug » ouvre un ticket.
- Communauté (0035) : consultations (`/consultations/<id>` côté client), notes de version (`/nouveautes`), incidents et page publique `/statut`.
- Modération avancée (0036) : signalement par la communauté (fiche `/v/<slug>`, fiche partenaire), appels des sanctions, modèles de décision, escalade automatique (cron moderation).
- Réseau et conformité (0037) : fusion de doublons, transfert d'espace, historique des niveaux, verrou de fiche publique, demandes RGPD, exports légaux, revue des accès, restriction IP et accès d'urgence des membres de l'équipe.
