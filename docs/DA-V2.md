# Direction artistique V2 : « le code des panneaux »

Proposition à comparer avec le site actuel (`/site`, `docs/IDENTITE-DE-MARQUE.md`). Visible sur `/v2` en `DEMO_MODE` seulement, jamais indexée.
Code : `src/app/v2/**`, `src/components/v2/**`. Le site actuel n'est pas touché.

Consigne : chaque choix doit s'appuyer sur ce qui marche dans le secteur, sur la psychologie et sur l'accessibilité, pas sur le goût. Les sources sont en bas.

## 1. Le concept

**La personne qu'on protège, ce n'est pas un système informatique : c'est la personne qui reçoit le faux RIB, l'appel « urgent » du faux président, le mail douteux.** Elle est souvent seule, pressée, et ce n'est pas son métier.

Le site lui parle donc avec un langage visuel qu'elle connaît déjà sans rien apprendre : **les panneaux de sécurité**.

| Panneau | Forme (ISO 3864) | Sens chez Sentinelle |
|---|---|---|
| Rouge barré | cercle, interdiction | **Stop** : ne payez pas |
| Ambre | triangle, avertissement | **Prudence** : vérifiez |
| Bleu | cercle plein, obligation | **À faire** : l'action à mener |
| Vert | carré, condition sûre | **Sûr** : confirmé, disponible |

Pourquoi ça convient à un dirigeant de TPE :
- **Rien à apprendre.** Ce code sert déjà sur la route, dans les ateliers, dans les ERP. Une alerte se comprend avant d'être lue.
- **La forme porte le sens, pas seulement la couleur** : environ 8 % des hommes ne distinguent pas bien le rouge du vert. Chaque panneau a sa forme, et il est toujours accompagné d'un mot (« Stop », « Prudence »…) : WCAG 1.4.1, « Utilisation de la couleur ».
- **Le même code sur le site et dans le produit** : on apprend sur la page d'accueil ce que l'alerte voudra dire le jour où elle s'affichera.

## 2. La psychologie derrière la structure

1. **La peur seule ne fait pas agir. La peur accompagnée d'une action, oui.** Méta-analyses : Tannenbaum et al. 2015 (127 articles) et Bigsby et Albarracín 2021. Un message de menace marche mieux quand il dit comment éviter le danger, et l'information sur l'efficacité de la réponse est ce qui pèse le plus. En pratique, le premier élément interactif de la page est **une action** (vérifier un IBAN ou un mail, avec la vraie API `/api/try`), pas une statistique effrayante.
2. **Nommer la manipulation aide à y résister** (inoculation : McGuire ; repris par les campagnes de prévention). Les escrocs se servent des leviers de Cialdini : **autorité** (« le patron le demande »), **urgence** et **rareté** (« c'est urgent »), et l'isolement (« n'en parlez à personne »). Le héros les montre comme « Quatre phrases qui doivent vous arrêter ».
3. **Déculpabiliser.** « Ça arrive à des gens attentifs. Les escrocs comptent sur la pression, pas sur la naïveté. » Une victime qui a honte signale tard, alors que chaque heure compte pour le rappel des fonds. C'est aussi la ligne de Cybermalveillance.gouv.fr.
4. **Une règle courte se retient : trois gestes.** Stop, je vérifie, je demande au vrai fournisseur, par un canal que je connais déjà. C'est la consigne que donnent les autorités contre la fraude au virement (vérifier par un contact connu, jamais par les coordonnées du message suspect), et c'est exactement ce que fait le produit.
5. **Se reconnaître d'abord.** « Que vous arrive-t-il ? » propose trois entrées par situation : le visiteur trouve son cas avant de lire une offre.
6. **L'urgence en premier pour une victime.** Sur Questions, le thème « Si vous êtes déjà victime » remonte en tête, avec un encadré « Stop » en haut de page.
7. **Lever l'objection du prix d'un seul mot** : « Gratuit », en vert, avant tout le reste de l'offre.
8. **Peu de choix dans la navigation** (loi de Hick) : trois entrées et un seul bouton principal, « Créer ma page gratuite ».
9. **Crédibilité** (Stanford Web Credibility Guidelines, Fogg) : la crédibilité vient de faits vérifiables, de prestataires nommés, de « ce qui est en construction » dit franchement, de pages datées. Aucun chiffre ni logo inventé : c'est la règle de l'équipe.

## 3. Palette (contrastes mesurés, WCAG 2.2)

| Rôle | Couleur | Contraste |
|---|---|---|
| Fond papier | `#F6F1E7` | — |
| Encre (texte) | `#1C1A17` | 15,4:1 sur papier |
| Encre douce (texte secondaire) | `#4F4943` | 7,9:1 sur papier, 6,9:1 sur sable |
| Sable (fond de section) | `#EBE2D0` | — |
| Nuit chaude (bandeaux) | `#24201B` | papier sur nuit : 14,4:1 |
| **Bleu action** (boutons, liens) | `#1A4FA3` | 6,9:1 sur papier ; blanc sur bleu : 7,8:1 |
| Bleu clair sur nuit | `#9DBCF0` | 8,4:1 |
| **Rouge stop** | `#B3261E` | 5,8:1 sur papier ; blanc sur rouge : 6,5:1 ; sur fond rosé `#FBE3DF` : 5,3:1 |
| **Ambre prudence** (texte) | `#7A4A00` | 6,1:1 sur `#FBE7B5` |
| Ambre du panneau (forme seulement) | `#F2B100` | jamais pour du texte |
| **Vert sûr** | `#1F5A3E` | 7,2:1 sur papier ; 6,8:1 sur `#E1EFE6` |

Tous les textes dépassent 4,5:1 (AA), la plupart 7:1 (AAA). Le fond papier, plutôt qu'un blanc pur, rend le site chaleureux et le distingue des outils bancaires froids. Le blanc reste réservé aux cartes, pour les faire ressortir.

Pourquoi un bleu pour l'action, alors que le site actuel est bleu nuit : ici le bleu ne sert **que** pour l'action à faire (bouton, lien), comme dans la norme ISO 3864. Ce n'est plus une couleur d'ambiance. Les liens restent soulignés : on ne compte pas sur la couleur seule.

## 4. Typographie

- **Atkinson Hyperlegible Next** (texte et titres) et **Atkinson Hyperlegible Mono** (IBAN, codes, saisie), gratuites, chargées par `next/font`.
- Dessinées par le Braille Institute pour les lecteurs malvoyants : les caractères ambigus (I, l, 1 ; O, 0 ; B, 8) sont bien différenciés. **C'est capital quand on compare un IBAN ou une adresse « à une lettre près ».**
- Taille de base **18 px**, interligne 1,6, titres en extra-gras. Les dirigeants de TPE ont souvent plus de 45 ans et lisent sur téléphone.
- Une seule famille : moins de poids à charger, et une cohérence entre le site et les données sensibles.

## 5. Illustrations et photos

- **Pas de hacker en capuche, pas de cadenas, pas de code binaire.** Ces clichés ne montrent pas la vraie menace (un humain qu'on manipule) et paraissent lointains au dirigeant.
- **Illustration = les panneaux eux-mêmes** et des **objets du quotidien** rendus en cartes : l'alerte en tête d'un mail, les deux boutons de réponse du fournisseur. Ils montrent le produit et le geste, pas une ambiance.
- **Photos (à venir, seulement avec des droits)** : reportage dans de vraies TPE (comptoir, atelier, cabine de camion, bureau de cabinet), lumière naturelle, des mains et des gestes (téléphone, facture papier) plutôt que des visages qui posent. Jamais de personne réelle présentée comme cliente sans son accord, jamais de banque d'images au sourire forcé.
- Exemples d'alerte : **génériques uniquement**, sans nom, domaine ni IBAN (règle de l'équipe).

## 6. Principes des composants

- **Panneau + mot**, toujours (`Sign`, `Pill`, `Status`). « Disponible » en vert, « En construction » en ambre.
- **Bordures noires de 2 px et ombre décalée pleine** pour ce qui compte (vérification, alerte, offre gratuite) : un relief net, lisible en contraste élevé, sans flou.
- **Cibles d'au moins 48 px** (WCAG 2.5.8 demande 24 px : 48 px pour les pouces et les mains moins sûres).
- **Focus très visible** : anneau de 3 px plus un halo de 6 px, sur fond clair comme foncé (2.4.7, 2.4.11).
- **Repli natif** (`<details>`) pour les questions, les détails techniques et le menu mobile : clavier et lecteurs d'écran, sans script.
- **Lien d'évitement, repères** (header, nav, main, footer), un seul `h1` par page, titres dans l'ordre.
- **Mouvement minimal**, désactivé avec `prefers-reduced-motion`.
- **Mobile dès 320 px** : une colonne, rien de caché qui serait indispensable.

## 7. Ton

- On vouvoie, avec des phrases courtes et un verbe d'action : « Je vérifie », « Appelez votre banque maintenant ».
- Bienveillant, jamais culpabilisant : on parle de pression, pas de naïveté.
- Honnête : « en construction » quand c'est le cas ; jamais « hébergé en France », mais « Conçu en France ».
- Slogan inchangé : « Ne payez plus jamais un escroc. »

## 8. Pages faites, pages restantes

Faites : `/v2`, `/v2/comment-ca-marche`, `/v2/securite`, `/v2/questions`.
Les autres liens (guide, partenaires, connecteurs, pages légales) pointent vers les pages actuelles.

## Sources

- Tannenbaum M. B. et al. (2015), *Appealing to fear: A meta-analysis of fear appeal effectiveness and theories*, Psychological Bulletin. https://pubmed.ncbi.nlm.nih.gov/26501228/
- Bigsby E., Albarracín D. (2021), *Self- and response efficacy information in fear appeals: a meta-analysis*. https://www.asc.upenn.edu/sites/default/files/2022-06/Bigsby%20and%20Albarracin.pdf
- Witte K. (1992), modèle EPPM (menace + efficacité).
- Cialdini R., *Influence* : autorité, rareté, urgence.
- ISO 3864-1 : couleurs et formes de sécurité.
- WCAG 2.2 (W3C) : 1.4.1, 1.4.3, 1.4.11, 2.4.1, 2.4.7, 2.4.11, 2.5.8.
- Braille Institute, Atkinson Hyperlegible. https://fonts.google.com/specimen/Atkinson+Hyperlegible/about
- Stanford Web Credibility Guidelines (B. J. Fogg).
- Cybermalveillance.gouv.fr, rapport d'activité 2024 (hameçonnage, première menace ; forte hausse des fraudes au virement). https://www.cybermalveillance.gouv.fr/medias/2025/03/CP_RA_VF.pdf
