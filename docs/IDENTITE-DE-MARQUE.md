# Identité de marque Sentinelle

Référence unique pour le site public, la console et les documents. Décidée le 7 décembre 2026.

## L'idée
**Sentinelle, c'est le veilleur bienveillant des petites entreprises.** Il ne fait pas peur, il ne bloque rien : il regarde avant vous, il vous dit quoi faire, et il prévient les voisins.
Le logo le dit déjà : l'**hexagone** (la France, et la forme d'une alvéole : chaque entreprise est une cellule du réseau) et la **serrure** (la sécurité).

## Personnalité et ton
- **Rassurant, direct, chaleureux.** Jamais alarmiste, jamais culpabilisant.
- Vouvoiement, phrases courtes, verbes d'action, mots de tous les jours (« payer », « vérifier », « prévenir »), jamais de jargon sans explication.
- On dit ce qui marche et ce qui est en construction. On ne promet rien qu'on n'a pas.
- Vocabulaire fixe : « faux RIB », « fraude au président », « faux fournisseur », « l'assistant » (jamais « l'agent » ni « l'IA » seule sur le site), « votre banque, votre expert-comptable, votre assureur ».
- Slogan : « Ne payez plus jamais un escroc. » Signature : « Conçu en France pour les TPE et PME. »

## Couleurs (jetons dans `src/app/globals.css`)
| Nom | Valeur | Rôle |
|---|---|---|
| Nuit | `#0d2556` (`brand-900`) | fonds d'identité, titres |
| Bleu Sentinelle | `#1a56cf` (`brand-600`) / `#1546ab` (`brand-700`) | actions, liens |
| Ciel | `#eef3fd` (`brand-50`) | fonds clairs, cartes |
| Balise | `#f08a24` (`beacon-500`) | l'accent chaleureux : le signal du veilleur (repris du parapluie). **Formes et illustrations seulement**, jamais pour du texte sur blanc (contraste insuffisant). Texte sur balise : Nuit. |
| Vérifié | `#0f7a55` | statut « vérifié », « disponible » |
| Alerte | `#b42318` | statut « ne payez pas » |

Règle : le bleu agit, la balise attire l'œil (un seul élément par écran), le vert et le rouge sont réservés aux statuts.

## Typographie
Une seule famille, Red Hat : **Display** pour les titres, **Text** pour le texte, **Mono** pour les IBAN, SIREN et codes. Échelle : 14 / 16 / 18 / 22 / 28 / 36 / 48 / 60 px. Titres en `text-balance`, lignes de moins de 75 caractères.

## Formes
- **L'alvéole** (hexagone du logo) est la forme signature : puces de liste, pastilles d'étape, badges de niveau de certification, motif de fond des en-têtes de page (alvéoles au trait, très légères).
- Rayons : 12 px pour les cartes, pilule pour les boutons et les badges.
- Pas de dégradé décoratif. Pas d'ombre grise générique : ombres teintées de bleu nuit, rares.

## Illustrations
- **Au trait** (1,5 px, Nuit), une seule touche de couleur : une alvéole Bleu Sentinelle, ou Balise pour le point qui demande l'attention.
- Des **schémas qui expliquent** plutôt que des décors : trajet d'une information, couches de protection, réseau d'un cabinet, déroulé d'une arnaque.
- **Aucune donnée fictive, aucune capture de la démo** sur le site public.

## Mouvement
Un seul moment animé par page, toujours désactivé si la personne a demandé de réduire les animations.

## Accessibilité (niveau visé : WCAG 2.1 AA)
Contraste 4,5:1 pour le texte, focus visible partout, cibles de 44 px, lien d'évitement, titres hiérarchiques, aucune information portée par la couleur seule, déclaration d'accessibilité publique.
