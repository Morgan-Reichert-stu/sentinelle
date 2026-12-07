# Sentinelle

**Ne payez plus jamais un escroc.**

Sentinelle est le **registre de confiance des entreprises**, avec une protection avancée contre la fraude et l'hameçonnage. Chaque entreprise y a une identité vérifiée (niveaux 1 à 4) ; ses partenaires la retrouvent, la vérifient et sont protégés des usurpations. Faux RIB, faux patron, faux fournisseur : Sentinelle les repère avant le virement, **alerte sans bloquer**, et fait **confirmer la demande par le vrai partenaire**. Conçu en France pour les TPE et PME.

L'entreprise ne paie jamais : ses partenaires (banque, expert-comptable, assureur) l'équipent.

## Démarrage

Prérequis : Node 22+, pnpm, Docker.

```bash
pnpm install
cp .env.example .env.local      # puis compléter avec les valeurs affichées par db:start
pnpm db:start                   # Supabase local (Docker)
pnpm db:reset                   # applique les migrations
pnpm seed                       # données de démo (efface tout, supprime les clés d'API)
pnpm dev                        # http://localhost:3000
```

Mails en local (codes de connexion) : Mailpit, http://localhost:54324.

### Comptes de démo (`DEMO_MODE=true`)

Mot de passe `Demo-Sentinelle-2026`, ou connexion rapide en tapant le raccourci à la place de l'adresse.

| Compte | Raccourci | Rôle dans la démo |
|---|---|---|
| `demo@sentinelle.test` | `demo` | Julien, Nova Services (reçoit le faux mail) |
| `sophie@sentinelle.test` | `demo 2` | Sophie, Nova Services (comptable, 2e personne connectée) |
| `elodie@trr.test` | `trr` | Élodie, Transports Rapides du Rhône (partenaire qui confirme ou dément) |
| `marc.roux@cabinet-fidelis.test` | `cabinet` | Marc, Cabinet Fidelis Expertise (portefeuille de clients) |
| `claire.martin@banque-pro.test` | `banque` | Claire, Banque Pro (certifie à l'ouverture du compte pro) |

Sans `ANTHROPIC_API_KEY`, l'analyse fonctionne en **mode hors ligne** (règles et textes types). Avec une clé, Claude rédige les explications ; il ne change jamais le score.

## Instances

| Instance | Adresse | `DEMO_MODE` | Fichier d'environnement local |
|---|---|---|---|
| Locale | http://localhost:3000 | `true` (en général) | `.env.local` |
| Démo en ligne | https://sentinelle-weld.vercel.app | `true` | `.env.production.local` |
| Réelle (sans démo) | https://sentinelle-reel.vercel.app | `false` | `.env.reel.local` |
| Base de développement | (en pause) | — | `.env.dev.local` |

Aucun de ces fichiers n'est versionné ; `.env.example` liste toutes les variables, sans valeur secrète. Commandes de déploiement et de migration : `CLAUDE.md`, section « Mise en ligne ».

Sur l'instance réelle : `DEMO_MODE=false`, `INVESTIGATION_STEP_DELAY_MS` vide ou `0`, CAPTCHA (`TURNSTILE_*`) et envoi de mails (`BREVO_API_KEY` ou `SMTP_*`) renseignés. Il manque l'un d'eux : un avertissement s'affiche dans les journaux au démarrage.

## Ce qu'il y a dans l'application

- **Console Sentinelle** (`src/app/(app)`) : Accueil, À traiter, Partenaires, Protection, Mon entreprise, Réglages.
- **Bureau simulé** (`/demo`, démo seulement) : messagerie, agenda, banque et factures génériques avec Sentinelle intégré, interrupteur avant/après, menu « Simuler ».
- **Réseau Sentinelle** : certification, page publique `/v/<slug>`, badge à poser sur son site, demandes de confirmation entre entreprises.
- **Espace partenaire** (`/portefeuille`) : cabinets, assureurs et banques équipent leurs clients (agrégats seulement).
- **Site public** (`/site` et pages vitrines).
- **Sécurité des comptes** : code à 6 chiffres sur adresse pro, double authentification, appareils, validation des actions sensibles sur le téléphone (`docs/SECURITE-COMPTES.md`).

## Architecture

```
src/
  app/            pages (console, auth, site public, démo) et routes API
  core/           métier serveur : auth, bus d'événements, réseau, protection, sécurité, intégrations
  ai/             analyse : outils, règles, score déterministe, orchestrateur, explication
  components/     interface partagée
  lib/            Supabase, variables d'environnement, formats, IBAN
  proxy.ts        session et redirections
supabase/migrations   schéma + règles d'accès (RLS) par entreprise
scripts/              données de démo, import de l'annuaire, démos API
```

Principes :
- **Les outils observent, les règles jugent, le LLM explique.** Le score est déterministe (`src/ai/scoring.ts`).
- **Les analyses passent par le bus d'événements** (`src/core/events`), en arrière-plan ; chaque événement est réservé de façon atomique (`pending` → `processing`) avant l'analyse, pour qu'il ne soit jamais analysé deux fois ; un événement bloqué ou en échec est relancé (`recovery.ts`, après chaque nouvel événement et par la tâche planifiée quotidienne `/api/cron/recover-events`, secret `CRON_SECRET`) ; en attendant, `unfinished.ts` la liste comme « Analyse non aboutie » pour À traiter (branchement dans `src/core/inbox.ts` en cours).
- **Isolation par entreprise** via la RLS Postgres ; journal d'audit non modifiable ; identifiants partagés uniquement sous forme d'empreintes.

Carte détaillée du code : `docs/CODEMAP.md`. Base de données, sécurité, RGPD : `docs/DATABASE.md`.

## Ce qui est simulé dans la démo

Registre des entreprises fictives, preuve bancaire, SMS, validation des partenaires agréés, détection des domaines sosies (aucune requête DNS), changement de carte SIM, attestation URSSAF, identité numérique et pièce d'identité. Tout est étiqueté dans l'interface.

## Scripts

| Commande | Rôle |
|---|---|
| `pnpm dev` | Serveur de développement |
| `pnpm typecheck` / `pnpm lint` / `pnpm test` | Vérifications et tests unitaires (lancés aussi par la CI GitHub à chaque push) |
| `pnpm db:start` / `pnpm db:stop` | Supabase local |
| `pnpm db:reset` | Réapplique les migrations (efface les données) |
| `pnpm db:types` | Régénère les types TypeScript du schéma |
| `pnpm seed` | Recrée les données de démo (refuse de tourner hors démo) |
| `pnpm directory:import` | Importe l'annuaire depuis l'API publique Recherche d'entreprises |
| `pnpm demo:crm <clé>` | Envoie un faux événement CRM par l'API publique |

Décisions produit et contexte : `CLAUDE.md`.
