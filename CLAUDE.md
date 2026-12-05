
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

## Décisions produit (figées le 5 décembre 2026)

**Ce qu'on présente :** une **solution de cybersécurité** pour PME, pas un ERP.
> Sentinelle, la couche de sécurité qui veille sur vos mails, votre agenda, vos contacts et vos virements.

- **Cible :** la fraude humaine au virement (faux changement de RIB, fraude au président, usurpation, hameçonnage).
- **Différenciation :** on juge une *situation* entière en croisant mail + IBAN + agenda + habitudes de paiement + réputation partagée, là où l'antispam ne voit que le mail et la banque que l'IBAN.
- **Principe :** on **alerte, on ne bloque pas**. Zéro friction, une explication claire et l'action à faire (contre-appel au numéro connu).
- **Forme de la démo :** un espace de travail familier (Mail, Agenda, Contacts, Banque, style « suite bureautique ») avec la sécurité intégrée. Plus tard : la même couche branchée sur les vrais outils (Gmail/Outlook, open banking).
- **Hors périmètre pour la démo :** mode configuration des pages, rôles personnalisés, renommage des modules, facturation complète. Ce sont des éléments de feuille de route, pas du MVP.

## Priorités restantes
1. Brancher l'IA en vrai : analyse des mails entrants, étapes affichées en direct, mode dégradé sans clé API.
2. Bouton « Simuler une attaque » pour la démo devant le jury.
3. Pitch et répétition de la démo (3 scénarios : faux RIB, fraude au président, paiement légitime sans friction).

## Repères techniques
- Démarrage : `pnpm db:start`, `pnpm db:reset`, `pnpm seed`, `pnpm dev`. Compte de démo : `demo@sentinelle.test` / `Demo-Sentinelle-2026`.
- Principe IA : **les outils observent, les règles jugent, le LLM explique.** Le score est déterministe (`src/ai/scoring.ts`) ; le LLM ne peut ni le baisser ni décider seul.
- Les modules communiquent par le bus d'événements (`src/core/events`), jamais en s'appelant directement.

## Structure de l'application (depuis le 5 décembre 2026)
- **Console Sentinelle** (`src/app/(app)`) = le vrai produit : Accueil sécurité, Alertes (+ détail `/alerts/[id]`), Tiers de confiance, Connecteurs, Règles, Importer, Paramètres.
- **Bureau simulé** (`src/app/demo`) = la démo « conditions réelles » : faux navigateur avec des outils tiers génériques (Messagerie, Agenda, Banque Pro) et Sentinelle intégré (bandeau dans le mail, complément latéral, carte de l'extension sur la banque, notification d'équipe).
  - Interrupteur **Sentinelle activé / désactivé** (cookie `sentinelle_demo`) pour montrer l'avant/après.
  - Menu **Simuler** dans la messagerie (faux RIB, fraude au président, hameçonnage, mail légitime) et **Nouveau virement** dans la banque : déclenchent une vraie analyse en direct.
- Ne jamais imiter une marque réelle dans le bureau simulé (pas de copie de Gmail, d'Outlook ou d'une vraie banque).

## Réseau Sentinelle (double vérification entre entreprises)
- Console `/reseau` : vue d'ensemble (partenaires, couverture, invitations, notifications), **Demandes reçues** (le partenaire confirme ou dément), **Certification** en 5 étapes (SIREN → domaine DNS → IBAN par la banque → contacts par SMS → dirigeant), **Ma page entreprise**.
- Invitation : `/reseau?invite=<tiers>` → lien `/rejoindre/<jeton>` (public) → inscription pré-remplie → certification.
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
