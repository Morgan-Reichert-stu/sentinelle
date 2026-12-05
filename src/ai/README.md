# Couche IA — ⏸ en attente

Le socle est posé, l'implémentation des agents viendra après l'ERP de base.

| Dossier | Rôle | État |
|---|---|---|
| `core/context.ts` | Accès aux données **en lecture seule**, cloisonné par entreprise | ✅ |
| `core/store.ts` | Écritures de l'IA (enquêtes, étapes, alertes) — jamais de donnée métier | ✅ |
| `core/llm.ts` | Client Claude (mode dégradé si pas de clé) | ✅ |
| `rules/` | Règles par défaut + moteur (poids, dimensions, surcharges par entreprise) | ✅ |
| `scoring.ts` | Formule de risque déterministe (Nouveauté / Pression / Enjeu / Réputation) | ✅ |
| `tools/` | Vérifications unitaires (domaine, IBAN, réputation, profil, calendrier, message) | 🚧 |
| `agents/` | Enquêteur, Vigie, Import, Consultant | 🚧 |
| `orchestrator/` | Reçoit les événements du bus et lance les agents | ⏸ stub |

Principe : **les outils observent, les règles jugent, le LLM explique.**
