# Sentinelle

**La couche de sécurité qui protège les PME de la fraude au virement** (faux changement de RIB, fraude au président, usurpation, hameçonnage). Sentinelle croise mails, IBAN, agenda, habitudes de paiement et réputation partagée, **alerte sans bloquer**, et permet de **faire confirmer une demande directement par le partenaire** (Réseau Sentinelle).

## Démarrage

Prérequis : Node 22+, pnpm, Docker.

```bash
pnpm install
cp .env.example .env.local      # puis compléter avec les valeurs affichées par db:start
pnpm db:start                   # Supabase local (Docker)
pnpm db:reset                   # applique les migrations
pnpm seed                       # données de démo
pnpm dev                        # http://localhost:3000
```

Comptes de démo (base locale) — mot de passe `Demo-Sentinelle-2026` :

| Compte | Rôle dans la démo |
|---|---|
| `demo@sentinelle.test` | Julien Moreau, Nova Services (client qui reçoit le faux mail) |
| `elodie@trr.test` | Élodie Faure, Transports Rapides du Rhône (partenaire qui confirme ou dément) |

Avec `DEMO_MODE=true`, un bouton « Jouer … » permet de basculer d'un compte à l'autre.

Sans `ANTHROPIC_API_KEY`, l'IA fonctionne en **mode hors ligne** (règles et textes types). Avec une clé, Claude analyse le texte des messages et rédige les explications.

## Ce qu'il y a dans l'application

- **Console Sentinelle** (`src/app/(app)`) : accueil sécurité, alertes et enquêtes, tiers de confiance, Réseau, connecteurs, règles.
- **Bureau simulé** (`/demo`) : faux navigateur avec messagerie, agenda et banque génériques, Sentinelle intégré, interrupteur avant/après, menu « Simuler » une attaque.
- **Réseau Sentinelle** (`/reseau`) : invitations, inscription des partenaires, certification en 5 étapes, demandes de confirmation entre entreprises.

## Architecture

```
src/
  app/            pages (console, démo, réseau, auth) et routes API
  core/           socle : auth et permissions, bus d'événements, audit, réseau, démo
  ai/             IA : cœur (lecture seule), règles, scoring, outils, agents, orchestrateur
  components/     interface partagée (ui, sécurité, réseau, démo)
  lib/            Supabase, env, formats, IBAN
supabase/migrations   schéma + règles d'accès (RLS) par entreprise
scripts/seed.ts       données de démo
```

Principes :
- **Les outils observent, les règles jugent, le LLM explique.** Le score de risque est déterministe (`src/ai/scoring.ts`) ; l'IA ne peut ni le baisser ni décider seule.
- **Les modules communiquent par événements** (`src/core/events`), analysés en arrière-plan.
- **Isolation par entreprise** via la RLS Postgres ; journal d'audit non modifiable ; identifiants partagés uniquement sous forme d'empreintes.

## Ce qui est simulé dans la démo

Registre des entreprises (jeu fictif), connexion bancaire, envoi des SMS et des mails d'invitation, connecteurs vers les outils tiers. Les analyses des mails préchargés par `pnpm seed` sont écrites à l'avance ; les nouveaux mails et virements sont analysés en direct.

## Scripts

| Commande | Rôle |
|---|---|
| `pnpm dev` | Serveur de développement |
| `pnpm typecheck` / `pnpm lint` | Vérifications |
| `pnpm db:start` / `pnpm db:stop` | Supabase local |
| `pnpm db:reset` | Réapplique les migrations (efface les données) |
| `pnpm db:types` | Régénère les types TypeScript du schéma |
| `pnpm seed` | Recrée les données de démo |

Voir aussi `CLAUDE.md` pour les décisions produit et le contexte du hackathon.
