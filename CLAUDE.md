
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
- **Démo :** console Sentinelle + bureau simulé (outils tiers génériques avec Sentinelle intégré).
- **Hors périmètre pour la démo :** configuration des pages, rôles personnalisés, facturation complète.

## Feuille de route validée (prochaines fonctionnalités)
1. **Annuaire des entreprises vérifiées** : recherche par nom / SIREN / domaine, fiche publique et niveau de certification.
2. **Bandeau « Expéditeur certifié »** dans la messagerie pour les mails des membres du réseau (rassurer, pas seulement alerter).
3. **Surveillance des domaines sosies** : alerte dans « À traiter » quand un domaine imitant le sien apparaît.
4. **Changements de RIB certifiés et diffusés** à tous les clients reliés.
5. **Base de menaces** : recherche (domaine, mail, IBAN, téléphone, lien), statuts gradués « signalé » / « confirmé », preuves conservées, **procédure de contestation et de retrait** (risque de diffamation + droits RGPD), jamais de liste publique en clair.
6. **Mini-formations** : « cas de la semaine » tiré d'une vraie alerte (indices + quiz de 3 questions), parcours par rôle, formation au bon moment après une alerte, suivi d'équipe, ton bienveillant (jamais de culpabilisation).

## Repères techniques
- Connexion : par **code à 6 chiffres** envoyé sur l'adresse **professionnelle** (messageries grand public refusées, à la connexion comme à l'inscription) ; mot de passe en option. En local, les mails arrivent dans Mailpit (http://localhost:54324). Modèle : `supabase/templates/magic_link.html`.
- Inscription sécurisée en 6 étapes. Dans `/signup` : 1. entreprise (SIREN ou nom, annonces BODACC affichées, radiée = bloquée ; déjà inscrite = « demander à rejoindre ») ; 2. la personne (prénom, nom, fonction) et son **droit d'inscrire l'entreprise** : représentant légal (nom comparé en direct au RNE ; trouvé = étape 5 déjà prouvée) ou mandaté par un dirigeant (dirigeant vérifié au RNE, son adresse pré-remplit la délégation), âge du domaine de l'adresse (RDAP) ; indices gardés dans `organization_members.signup_signals` ; 3. adresse pro prouvée par **code à 6 chiffres** (plus de mot de passe), attestation sur l'honneur + accord. Aide repliable à chaque étape, erreurs rattachées au champ, brouillon gardé dans l'onglet (jamais le code), reprise si l'espace n'a pas pu être créé après le code. Puis `/inscription/verification` : 4. identité (identité numérique ou pièce + selfie, **simulées en démo** ; ou attestation cabinet/banque), 5. lien avec l'entreprise (dirigeant au RNE comparé en direct, sinon délégation validée par le dirigeant, ou code par courrier au siège), 6. téléphone de confiance (code SMS, simulé : code affiché en démo). Codes hachés, 5 essais, expirés (table `signup_challenges`, migration 0023). Publier un RIB certifié ou déclarer un IBAN exige l'identité vérifiée (`src/core/account/verified.ts`). Entreprises libres pour tester : 904123577, 881234561, 793456120.
- Règles (`/rules`) : niveau de vigilance par entreprise (Détendu 55 / Équilibré 40 / Strict 25, colonne `organizations.alert_threshold`), exemples concrets, déclenchements du mois, activation par règle ; formule et poids dans « Détails techniques ».
- Base de données (technique, sécurité, RGPD, limites avant production) : `docs/DATABASE.md` (en anglais).
- Démarrage : `pnpm db:start`, `pnpm db:reset`, `pnpm seed`, `pnpm dev`. Compte de démo : `demo@sentinelle.test` / `Demo-Sentinelle-2026`.
- Principe IA : **les outils observent, les règles jugent, le LLM explique.** Le score est déterministe (`src/ai/scoring.ts`) ; le LLM ne peut ni le baisser ni décider seul.
- Les modules communiquent par le bus d'événements (`src/core/events`), jamais en s'appelant directement.

## Structure de l'application (depuis le 5 décembre 2026)
- **Console Sentinelle** (`src/app/(app)`) = le vrai produit, 6 entrées : **Accueil** (état de protection, score de résilience, prochaines actions), **À traiter** (boîte unique : alertes, demandes, usurpations, domaines sosies, changements de RIB certifiés, tâches), **Partenaires** (carnet des tiers + statut réseau : certifiés / à inviter / invitations en cours, couverture fournisseurs), **Protection** (base de menaces, domaines surveillés, formations), **Mon entreprise** (uniquement mon identité : page certifiée, certification, changements de RIB, clients qui me font confiance), **Réglages** (connecteurs, API et intégrations, import, règles). Recherche ⌘K dans la barre du haut.
- **Bureau simulé** (`src/app/demo`) = la démo « conditions réelles » : faux navigateur avec des outils tiers génériques (Messagerie, Agenda, Banque Pro) et Sentinelle intégré (bandeau dans le mail, complément latéral, carte de l'extension sur la banque, notification d'équipe).
  - Interrupteur **Sentinelle activé / désactivé** (cookie `sentinelle_demo`) pour montrer l'avant/après.
  - Menu **Simuler** dans la messagerie (faux RIB, fraude au président, hameçonnage, mail légitime) et **Nouveau virement** dans la banque : déclenchent une vraie analyse en direct.
- Ne jamais imiter une marque réelle dans le bureau simulé (pas de copie de Gmail, d'Outlook ou d'une vraie banque).

## Réseau Sentinelle (double vérification entre entreprises)
- Console `/reseau` : vue d'ensemble (partenaires, couverture, invitations, notifications), **Demandes reçues** (le partenaire confirme ou dément), **Certification** en 5 étapes (SIREN → domaine DNS → IBAN par la banque → contacts par SMS → dirigeant), **Ma page entreprise**.
- Invitation : depuis la fiche du tiers dans **Partenaires** (`/partenaires?id=<tiers>&invite=1` ; l'ancien `/reseau?invite=` redirige) → lien `/rejoindre/<jeton>` (public) → inscription pré-remplie → certification.
- Depuis une alerte (complément mail, extension banque, détail d'alerte) : bouton « Demander confirmation à <partenaire> ». Réponse « Ce n'est pas nous » ⇒ fraude confirmée + signalement + alerte d'usurpation chez le partenaire ; « C'est bien nous » ⇒ alerte close + Sentinelle apprend (domaine / IBAN de confiance).
- Outil d'enquête `check_network` : domaine / IBAN certifiés ou non par le partenaire.
- **Simulé en démo** (`DEMO_MODE=true`) : registre des entreprises (`src/core/network/registry-data.ts`), preuve DNS si l'enregistrement est absent, connexion bancaire, envoi des SMS et des mails d'invitation. La vérification DNS, elle, est réellement tentée.
- Comptes : `demo@sentinelle.test` (Nova Services, client) et `elodie@trr.test` (TRR, partenaire), mot de passe `Demo-Sentinelle-2026`. Bouton « Jouer … » pour basculer.

## Interconnexion (CRM, ERP, compta…)
- Cadre de connecteurs : `src/core/integrations/` — contrat `Connector` (`toPivot`), modèle pivot validé par Zod, ingestion idempotente avec rapprochement des tiers (identifiant externe > SIREN > TVA > IBAN > domaine > nom), tables `integrations` et `external_refs`.
- API publique (clé `Authorization: Bearer stl_live_…`, créée dans Réglages > API et intégrations) :
  `POST /api/v1/events` (format pivot), `POST /api/v1/webhooks/{connecteur}` (format de l'outil), `POST /api/v1/checks` (vérification instantanée d'un IBAN / mail).
- Démo en direct : créer une clé, puis `pnpm demo:crm <clé>` → l'alerte « Nouvel IBAN » arrive dans À traiter.
- `pnpm seed` supprime les clés d'API : en recréer une avant la démo.

## Protection (base de menaces, domaines sosies, formations, RIB certifiés)
- `/protection` : recherche dans la base de menaces (statuts « signalé » / « confirmé », signalement, **contestation**) ; jamais de liste en clair ni d'identité de qui a signalé.
- `/protection/domaines` : variantes du domaine de l'entreprise ; en démo, **aucune requête DNS réelle** (détection simulée et étiquetée), pour ne pas viser de vrais sites tiers.
- `/protection/formations` : cas de la semaine tiré de la dernière alerte, 4 modules avec quiz, suivi d'équipe sans classement des erreurs.
- Changement de RIB certifié : Mon entreprise > Certification > étape 3 → diffusé aux clients reliés → « Mettre à jour ma fiche fournisseur » dans À traiter.
- Score de résilience : `src/core/resilience.ts` (certification 25, fournisseurs certifiés 25, alertes traitées 20, formation 15, domaines 15).

## Équipe et logiciel RH
- `/settings/equipe` (permission `team.manage`) : membres (rôle, responsable, plafond de validation, source Manuel / Logiciel RH, désactivation), organigramme, absences et déplacements (utilisés par la détection de fraude au président), **destinataires des alertes** par catégorie (table `alert_routes`, aucun choix = personne concernée + dirigeants/admins). À la création d'une alerte : catégorie déduite des règles, destinataires enregistrés dans `alert_recipients`, absents remplacés par leur responsable (`src/core/team/alert-routing.ts`). Filtre « Pour moi » et pastille « Pour vous » dans À traiter ; `pnpm alerts:route` route les alertes ouvertes plus anciennes.
- Garde-fous : pas de modification de son propre rôle, on ne modifie que les membres placés sous soi, pas d'attribution d'un rôle ≥ au sien (sauf dirigeant), pas de boucle hiérarchique, jamais sans dirigeant actif.
- Connecteur RH de démonstration `demo-sirh` (`src/core/integrations/connectors/demo-sirh.ts`) : arrivées, mises à jour, départs (accès coupé + notification), congés et déplacements → modèle pivot `employee` / `absence`. Bouton « Synchroniser maintenant » (`src/core/team/sirh-demo.ts`) ou webhook `POST /api/v1/webhooks/demo-sirh`. Rejouable sans doublon.
- Indicateurs : `/protection/indicateurs` (base de menaces + protection de l'entreprise, calculés en base, `src/core/protection/kpi.ts`).

## Badge « Entreprise vérifiée » (à poser sur son site)
- Code à coller : `<div data-sentinelle-badge="<slug>"></div><script src="<app>/badge.js" async></script>` — donné dans Mon entreprise > Badge pour mon site (`/reseau/badge`), dès le Niveau 2 (un domaine prouvé).
- `GET /badge.js` (script, Shadow DOM) → `GET /api/badge/<slug>` : le serveur juge d'après l'origine envoyée par le navigateur (Origin/Referer) ; vert sur un domaine certifié (sous-domaines compris), rouge « Badge non valide sur ce site » ailleurs. Logique : `src/core/badge/badge.ts`.
- Un clic ouvre la fiche officielle publique `/v/<slug>` (sans connexion, aucune donnée sensible) qui alerte si l'on vient d'un site non officiel.
- Démo : onglets « Transports Rapides du Rhône » du bureau simulé — vrai site `trr-transports.fr` et faux site `trr-transport.fr` qui a copié le badge. Le site simulé (`demo_host` / `demo_from`) n'est accepté qu'en `DEMO_MODE`.
- Limites assumées : une simple image copiée n'interroge pas Sentinelle (d'où « cliquez sur le badge ») ; un site qui supprime l'en-tête Referer obtient sur la fiche un message neutre (« vérifiez l'adresse »), jamais une validation.

## Annuaire des entreprises (base Sirene)
- `pnpm directory:import [--dep 69,38] [--pages 20] [--category PME,ETI]` : import depuis l'API publique « Recherche d'entreprises » (recherche-entreprises.api.gouv.fr, sans clé, ≤ 4 req/s). Table `directory_companies` (migration 0011). Le filtre département porte sur les établissements : le siège peut être ailleurs.
- Minimisation : personnes morales uniquement, unités diffusibles et actives, aucun dirigeant stocké. Les SIREN des entreprises fictives de la démo ne sont jamais écrasés.
- `/annuaire` (bouton « Ajouter » de Partenaires, ⌘K) : recherche par nom, SIREN ou domaine certifié ; membres du réseau en premier (niveau), sinon « Non revendiquée » ; « Ajouter » crée la fiche partenaire pré-remplie.
- Inscription et certification consultent `src/core/directory/directory.ts` (registre de démo puis Sirene). Production : fichier stock Sirene (data.gouv.fr) + mises à jour quotidiennes, dirigeants vérifiés en direct au RNE.

## Vidéo de démo
- `video/sentinelle-demo.mp4` (1080p, 30 i/s, ~86 s, muette ; non versionnée). Régénérer : `node --env-file=.env.local --experimental-strip-types video/scripts/capture.ts` (captures de la vraie interface, Chrome du système), puis `node --experimental-strip-types video/scripts/render.ts` (`--stills 12,30` pour des images de contrôle).
- Scénario et zooms : `video/scripts/scenes.js` (coordonnées CSS 1920×1080 des captures) ; moteur : `video/scripts/render.js` (canvas + encodeur H.264 de Chrome + mp4-muxer).

## Espace partenaire (cabinets, assureurs, banques) — deux voies d'inscription
- **Seul** : l'entreprise s'inscrit et prouve elle-même chaque élément (parcours `/signup` + certification).
- **Via un partenaire AGRÉÉ** : à l'inscription on choisit « Une entreprise / un cabinet d'expertise comptable / un assureur ou courtier / une banque » (`organizations.kind`). Un partenaire fait d'abord vérifier son habilitation (`partner_status` : Ordre des experts-comptables, ORIAS, ACPR ; simulé en `DEMO_MODE`), puis équipe ses clients par SIREN dans `/portefeuille`.
- Client déjà inscrit → demande dans « À traiter » (ce qu'il verra / ne verra jamais), acceptation ou refus, retrait d'accès dans Mon entreprise. Client sans espace → lien `/signup?partner=<jeton>` avec accord explicite.
- Le partenaire ne voit que des agrégats (niveau, score de résilience, nombre d'alertes et gravité, liens entre ses clients), jamais mails, IBAN ni montants (`src/core/partners/portfolio.ts`). Graphe du réseau entre ses clients.
- Attestation : cabinet/assureur attestent identité + dirigeant ; la banque, à l'ouverture du compte pro, atteste aussi l'IBAN. Appliquée seulement si le SIREN correspond ; le client n'a plus qu'à prouver son domaine pour atteindre le niveau 4.
- Comptes de démo : `marc.roux@cabinet-fidelis.test` (Cabinet Fidelis Expertise) et `claire.martin@banque-pro.test` (Banque Pro), mot de passe `Demo-Sentinelle-2026`.

## Application installable (PWA)
- `src/app/manifest.ts` (plein écran, couleurs, raccourcis À traiter / Vérifier / Annuaire), icônes `public/icons/` (générées par `scripts/make-icons.ts`), service worker `public/sw.js` (production seulement ; pages et données jamais en cache, page `public/offline.html` hors ligne).
- Mobile : barre d'onglets en bas (`src/components/layout/mobile-tab-bar.tsx`), zones sûres des encoches respectées.

## Mise en ligne
- Base en ligne : projet Supabase `sentinelle` (compte Epitech, réf. `mcycdvqigknsczacgvdl`), migrations poussées avec `pnpm exec supabase db push --remote`, données de démo avec `node --env-file=.env.production.local --experimental-strip-types scripts/seed.ts` (`.env.production.local` : non versionné).
- **Code** : dépôt privé GitHub `Morgan-Reichert-stu/sentinelle`, branche `main` (la branche locale `sentinelle-mvp` suit `origin/main`). Après chaque commit : `git push origin sentinelle-mvp:main`. Chaque session ne committe que ses propres fichiers.
- **Instance réelle (sans démo)** : https://sentinelle-reel.vercel.app (projet Vercel `sentinelle-reel`), base Supabase `sentinelle-reel` (réf. `xvvdrkumjafannuaamvq`, aucune donnée fictive). Variables et mot de passe de la base dans `.env.reel.local` (non versionné). Déployer : `VERCEL_ORG_ID=team_hAro1VQZfWWXRP4Y5Pw1h2jf VERCEL_PROJECT_ID=prj_hzNELGOxn44ADNT6G6PfL8Ny5EYL npx vercel@68.6.0 deploy --prod --yes` (sans ces variables, on déploie la démo). Migrations : `pnpm exec supabase db push --remote=xvvdrkumjafannuaamvq`. Mails par le SMTP Brevo (expéditeur Gmail provisoire : prévoir un domaine). Auth configurée depuis une copie de `supabase/config.jsonc` (URL du site, SMTP) via `supabase config push --workdir … --remote=…`.
- **Base de développement** : projet Supabase `sentinelle-dev` (réf. `fqnjlomktphrkcjacxue`, organisation « epitech »), **en pause depuis le 7 décembre 2026** (limite de 2 projets gratuits : développer sur la base locale), copie de la démo (mêmes migrations et données) pour développer sans toucher la production. Clés dans `.env.dev.local` (non versionné) ; migrations : `pnpm exec supabase db push --remote=fqnjlomktphrkcjacxue`.
- **Production** : https://sentinelle-weld.vercel.app (compte Vercel personnel, projet `sentinelle`), base Supabase en ligne. Redéployer : `npx vercel@68.6.0 deploy --prod --yes` (automatique à chaque push une fois Vercel relié à GitHub). Variables : URL et clé publique Supabase, `SUPABASE_SERVICE_ROLE_KEY`, `DEMO_MODE`, `ENABLE_RDAP` (pas de clé Anthropic en ligne : texte de secours pour les explications). `.vercelignore` exclut les secrets locaux.

## Facture électronique (réforme : réception obligatoire depuis le 1er sept. 2026, émission PME/TPE au 1er sept. 2027)
- Positionnement : Sentinelle **n'est pas** une plateforme agréée et ne transporte pas les factures. Il reçoit une copie des données (norme EN 16931) et vérifie qu'on paiera la bonne personne : « les plateformes garantissent qu'une facture est valide, Sentinelle qu'elle est légitime ». Canal de distribution possible : intégration en marque blanche par les plateformes agréées.
- Modèle pivot `invoice` + `ingestInvoice` (migration 0015 : `invoices.payment_iban`, `source = 'einvoice'`, `platform`, `einvoice_format`) → événement `invoice.received` → analyse (IBAN comparé à l'IBAN **certifié** du fournisseur, pays, habitudes de montant, réseau) → alerte routée (catégorie faux RIB).
- Connecteur de démo `demo-pa` (`src/core/integrations/connectors/demo-pa.ts`), aussi via `POST /api/v1/webhooks/demo-pa`.
- Bureau simulé : onglet « Factures reçues » (`/demo/factures`), menu Simuler : facture avec IBAN modifié / facture habituelle. Module de formation « Facture électronique : les arnaques à connaître ».

## Connexion rapide et présence (démo)
- En `DEMO_MODE` uniquement : taper « demo » (Julien, Nova), « demo 2 » (Sophie, Nova), « trr », « cabinet » ou « banque » à la place de l'adresse connecte directement ; boutons « Démo rapide » sous le formulaire.
- Présence en temps réel (`src/components/layout/presence.tsx`, Supabase Realtime, canal par entreprise) : bulles des collègues connectés en haut à droite, avec la page où ils se trouvent. Production : passer en canal privé avec autorisation.
- Slogan (depuis le 7 décembre 2026) : « Ne payez plus jamais un escroc. » Sous-titre : « Faux RIB, faux patron, faux fournisseur : Sentinelle les repère avant le virement. Conçu en France pour les TPE et PME. » Dire « conçu en France », jamais « hébergé en France » (Vercel aux États-Unis, Supabase à Francfort).

## Validation des actions sensibles sur le téléphone
- Principe (« number matching ») : l'ordinateur affiche un **code à 2 chiffres** ; la personne le **saisit** sur son téléphone déjà connecté (un simple « Accepter » ne suffit pas). 2 minutes, 3 essais, usage unique, liée à la valeur validée (empreinte de l'IBAN, du nom de clé). « Ce n'est pas moi » refuse et trace dans le journal d'audit.
- Actions protégées : publier un RIB certifié, déclarer un IBAN, créer une clé d'API (`src/core/auth/approval-actions.ts` pour en ajouter). Côté serveur : `consumeApproval()` (`src/core/auth/approvals.ts`) au début de l'action ; côté formulaire : `<ActionForm approval="…">` ou `useApprovalGate()`.
- Table `action_approvals` (migration 0016, sans politique RLS : serveur seulement, le code n'est jamais envoyé au téléphone). Canal Realtime `approvals:user:<id>` (ne transporte que des signaux ; production : canal privé).
- Téléphone : la demande s'affiche sur tout autre appareil connecté au même compte ; écran `/valider`. Démo sur un seul écran : lien « Ouvrir l'écran de validation » dans la fenêtre du code.

## API publiques (autocomplétion, correction, signaux)
- Recherches côté serveur dans `src/core/lookups/` (cache mémoire, délai court : une API lente ne bloque jamais) ; route publique limitée `GET /api/lookup/{company|address|vat}?q=` (40 req/min/IP, utilisée par l'inscription).
  - **Entreprise** : démo → annuaire importé → API « Recherche d'entreprises » (sans clé). Aucun dirigeant renvoyé.
  - **Adresse** : Base Adresse Nationale via la Géoplateforme IGN (`data.geopf.fr/geocodage`, sans clé).
  - **TVA** : calculée depuis le SIREN, vérifiée au registre européen **VIES** (souvent saturé : « indisponible » affiché, jamais inventé ; simulé pour les SIREN fictifs).
  - **Âge du domaine** : RDAP (`rdap.nic.fr` pour les .fr, `rdap.org` sinon) ; âges simulés et étiquetés pour les domaines frauduleux fictifs de la démo.
  - **Annonces légales** : BODACC (open data DILA) → procédure collective, radiation, modification récente. Démo : Bureau Plus (792456121) en redressement judiciaire, Clean & Net (841339716) changement de gérant.
- Aides de saisie sans réseau (`src/lib/smart-fields.ts`) : IBAN (blocs de 4, pays, clé, correction d'une inversion), téléphone (plan ARCEP : mobile, fixe, box, **surtaxé**), faute de frappe dans le mail. Composants `src/components/forms/` (`Autocomplete`, `IbanInput`, `PhoneInput`, `AddressInput`, `EmailTypoHint`).
- Branché sur : inscription (entreprise par nom ou SIREN, TVA + VIES, adresse si hors registre, mail), connexion (mail), certification (IBAN, téléphone), portefeuille (IBAN), fiche partenaire (« Registres officiels » : SIREN, TVA, BODACC + bandeau si procédure).
- Analyse : outil `check_legal_notices` + règles `counterparty.insolvency` (30), `counterparty.struck_off` (45), `counterparty.recent_change` (15) ; `check_domain` utilise RDAP. L'écran Vérifier affiche l'âge du domaine et les annonces légales du tiers.

## Vérifications d'identité renforcées (migration 0018)
- **Dirigeant** (certification, étape 5) : le nom déclaré est comparé **en direct** aux dirigeants du Registre national des entreprises (RNE), exposés sans clé par l'API Recherche d'entreprises (`src/core/lookups/representatives.ts`). Rien d'autre que le résultat n'est gardé. Puis on prouve l'identité de la personne, au choix : identité numérique certifiée, pièce d'identité et selfie (prestataire certifié par l'ANSSI), ou attestation du cabinet ou de la banque. Les deux premières sont **simulées en démo** ; l'attestation est réelle si un partenaire l'a donnée. Composant : `src/components/network/identity-methods.tsx`.
- **Changement de carte SIM** (`src/core/lookups/sim-swap.ts`) : sur l'écran « Vérifier », le numéro de rappel des alertes (panneau et barre mobile) et les interlocuteurs d'une fiche partenaire. **Simulé en démo** : le mobile d'Olivier Marchand (Bureau Plus) et le 06 12 98 44 10 ont « changé de SIM ». Production : API opérateurs (CAMARA SIM Swap).
- **Attestation de vigilance URSSAF** sur la fiche fournisseur (Registres officiels) : statut, échéance, vérification par le code de sécurité (`src/app/(app)/partenaires/actions.ts`, **simulée en démo** ; un code commençant par « X » est refusé). Démo : TRR et CloudNet en règle, Bureau Plus expirée.
- Mention « Made in France » (`src/components/made-in-france.tsx`) : connexion, barre latérale, menu « Plus » sur mobile.

## Agent IA et assistant (repris de la branche `master` de l'équipe, sans son interface)
- **Repris** : la charte et les rôles des agents (`src/ai/prompts`), la boucle d'agent Claude (`src/ai/core/agent-loop.ts`), les compétences **en lecture seule** (`src/ai/skills` : vérifier un identifiant, alertes ouvertes, détail d'une alerte, niveau de protection, trouver une page, fiche du guide), l'assistant par règles (`src/core/assistant`). **Non repris** : pool d'agents par événement, téléphonie, WhatsApp, Gmail, pièges, administration, scène 3D, interface.
- **Entraînement à la demande** (jamais en continu) : Réglages > Règles > « Entraîner sur nos données » (`src/ai/training/train.ts`). Apprend des alertes confirmées fraude / légitimes / écartées et des analyses sous le seuil (180 jours), calcule la fiabilité de chaque règle et propose : renforcer, alléger, mettre en pause une règle, ajuster le seuil (sans jamais laisser passer une fraude connue). Claude, s'il y a une clé, ne voit que des compteurs et explique ; il ne change aucun chiffre. Une personne avec `rules.manage` applique ou refuse. Tables `agent_trainings`, `rule_suggestions` (migration 0022).
- **Assistant in-app** (bulle « Assistant » en bas à droite de la console, `src/components/assistant`) : répond, vérifie un IBAN / mail / numéro / site, dit ce qui attend, explique une arnaque, propose les bonnes pages et ouvre une page quand on le lui demande (« ouvre les partenaires »). Liste fermée de pages (`src/core/assistant/pages.ts`). Sans clé Anthropic (cas de la production) : réponses par règles.

## Sécurité des comptes (V1)
- Détail, état réel / simulé et mise en service de l'instance réelle : `docs/SECURITE-COMPTES.md`.
- **Démo et réel séparés** : sans `DEMO_MODE`, `/demo` et `/visite` sont en 404, les adresses `.test` sont refusées, `pnpm seed` refuse de tourner ; bandeau « Version de démonstration » sur connexion et inscription quand `DEMO_MODE=true`.
- **CAPTCHA Turnstile** (`NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`) et **limites d'usage** en base (`rate_limits`, `src/core/security/rate-limit.ts`) sur connexion, inscription et recherches publiques.
- **Double authentification TOTP** (Réglages > Sécurité, `/settings/securite`) : demandée à chaque connexion une fois activée (`/login/2fa`) ; obligatoire hors démo pour les actions bancaires des rôles owner/admin/manager/accountant ; réinitialisable par un administrateur (Équipe).
- **Appareils** (`user_devices`) : mail « Nouvelle connexion » (Brevo en production, Mailpit en local), déconnexion d'un appareil ou de tous.
- **Téléphone de confiance par QR code** (`/appareil/<jeton>`), SMS seulement en démo. **Courrier au siège** et **titulaire de l'IBAN (DSP2)** : adaptateurs dans `src/core/providers/` (simulés en démo, prestataires à brancher).
- Migration 0024 (`account_security`). Local : si `supabase start` réclame une image PostgREST introuvable, c'est `supabase/.temp/rest-version` (version du projet lié) : la remplacer le temps du démarrage par une version présente localement.
