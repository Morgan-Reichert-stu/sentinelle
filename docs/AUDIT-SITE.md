# Audit du site public — 7 décembre 2026

Pages auditées (ordinateur 1440 px et mobile 390 px) : accueil `/site`, Comment ça marche, Connecteurs, Sécurité, Observatoire, Partenaires, Équipe, Guides (`/guide`, `/guide/[situation]`), lettre mensuelle `/newsletter`, Mentions légales, Confidentialité, Connexion, Inscription.
Référentiels : compétences frontend-design, web-design-guidelines (Vercel), ui-ux-pro-max, accessibility (WCAG 2.1 AA), marketing-psychology, humanizer.

Note : 0 = absent, 1 = faible, 2 = correct, 3 = bon.

## 1. Cohérence du style et de l'information — 1/3
- **Trois coquilles différentes** : `SiteShell` (nouvelles pages), `OnboardingShell` (pages légales, inscription), en-tête maison des guides et de la lettre (logo + « Guide : Que faire si… ? »). On change de site en changeant de page.
- **Toutes les pages commencent par le même bandeau bleu uni**, sans image ni signe distinctif : on ne sait pas sur quelle page on est.
- Les mêmes informations sont dites différemment selon les pages (« faux patron » / « faux dirigeant » ; « IA » / « assistant » / « agent »).
- Les statuts « Disponible » / « En construction » n'existent que sur Connecteurs.

## 2. Identité de marque — 1/3
- Le logo (hexagone de la France + serrure) n'est presque pas exploité : aucun motif, aucune forme récurrente, aucune illustration qui en découle, sauf cinq petits dessins au trait sur l'accueil.
- Palette réduite à des bleus : sérieux mais froid, rien de « sympa ». La photo du hero apporte un orange (le parapluie) qui n'existe nulle part ailleurs.
- Le ton varie : institutionnel ici, technique là (poids des règles, RLS), marketing ailleurs.

## 3. Facilité à trouver les réponses — 1/3
- **Pas de FAQ** : les objections d'un dirigeant (« ça bloque mes paiements ? », « vous lisez mes mails ? », « qui paie ? ») n'ont pas de réponse directe.
- La barre ne montre pas « Pour qui » : banques, cabinets et assureurs ne trouvent leur page qu'en bas de page.
- Pages longues sans sommaire (Sécurité, Observatoire, Partenaires) et sans « suite » : chaque page est un cul-de-sac.
- Les guides (« Que faire si… ? ») sont la meilleure ressource du site mais sont isolés.

## 4. Rassurance — 2/3
- Points forts : sources officielles citées, chiffres vérifiés, « on alerte, on ne bloque pas », gratuit, conçu en France, statut honnête de ce qui est en construction.
- Manques : aucune page « Accessibilité » ni contact visible ; la confiance repose sur du texte, jamais sur un signe visuel récurrent (badge vérifié, sceau des sources) ; le bouton ProConnect de la connexion promet une connexion qui n'existe pas encore.

## 5. Illustrations — 1/3
- Pas de schéma pour expliquer : trajet d'une information (Connecteurs), couches de sécurité, réseau d'un cabinet, déroulé d'une arnaque.
- Les rares illustrations sont petites et décoratives.

## 6. Accessibilité — 2/3
- Bon socle : lien d'évitement (site), focus visibles, `prefers-reduced-motion`, raisons des verdicts visibles, cibles ≥ 44 px dans la barre.
- À corriger : pages légales et guides sans lien d'évitement commun ; tableaux longs sur mobile ; quelques textes gris clair sur fond bleu clair (contraste à vérifier) ; pas de déclaration d'accessibilité.

## 7. Sensation de développement constant — 0/3
- Rien ne montre que le produit avance : pas de journal des nouveautés, pas de feuille de route, pas de date de mise à jour visible (sauf l'Observatoire).
- Pourtant le dépôt contient un historique riche et daté : c'est une preuve réelle, inexploitée.

## 8. Style agréable, joli, sympathique — 1/3
- Propre mais austère : beaucoup de texte, peu de respiration, aucune couleur chaude, pas de moment de plaisir hors du hero.

## Ce qui est fait dans la refonte
Voir `docs/IDENTITE-DE-MARQUE.md` (référence) et le journal des commits du 7 décembre 2026.
