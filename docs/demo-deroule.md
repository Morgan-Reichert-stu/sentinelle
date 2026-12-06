# Démo Sentinelle : déroulé (5 à 7 minutes)

Site : https://sentinelle-weld.vercel.app · Visite animée (secours) : https://sentinelle-weld.vercel.app/visite

## Avant de monter sur scène (2 minutes)
- Ouvrir 2 onglets connectés : **Nova** (taper `demo` dans le champ adresse de /login) et **TRR** (fenêtre privée, taper `trr`).
- Onglet de secours : `/visite` (avance au clic ou →, `F` plein écran ; `/visite#28` = coulisses de l'analyse).
- Zoom navigateur à 110 %, notifications coupées.

## Le fil (Julien, gérant de Nova Services, 8 personnes)
1. **Accueil** (`/`) : « 4 situations attendent votre décision », 3 choses à faire, protection dite en mots.
2. **Le faux RIB arrive dans le mail** : menu utilisateur > Bureau simulé > Messagerie > mail « Changement de coordonnées bancaires, URGENT » de TRR : bandeau rouge et verdict « Ne payez pas » dans le mail.
   - Montrer l'interrupteur **Sentinelle activé / désactivé** : le même mail sans protection.
3. **Comment il sait** : `/visite#28` (coulisses : mail → bus d'événements → 8 vérifications → règles, score 86 → l'agent explique → Julien et Sophie prévenus). Phrase clé : « les outils observent, les règles jugent, l'agent explique ».
4. **Le verdict dans la console** : `/a-traiter`, alerte TRR : verdict en mots, 3 raisons, « Vérifier auprès de Transports Rapides du Rhône ».
5. **Le réseau** : cliquer « Vérifier auprès de… », passer sur l'onglet **TRR** > À traiter > répondre « Ce n'est pas nous » ; revenir sur Nova : fraude confirmée, base de menaces enrichie, TRR prévenue de l'usurpation.
6. **L'assistant** (bouton « Assistant » en bas à droite) : « Qu'est-ce qui m'attend ? », coller `LT11 7300 0012 3456 7890` (verdict Danger), « ouvre les partenaires » (il ouvre la page).
7. **L'agent apprend de nos décisions** : Réglages > Règles > « Entraîner sur nos données » : propositions chiffrées (renforcer « Domaine sosie »…), appliquées seulement si on clique.
8. **Si le mal est fait** : bouton rouge « J'ai payé un fraudeur » : procédure minutée, dossier de preuves.
9. **Les partenaires** (si le temps) : se connecter `cabinet` : portefeuille et liens entre clients, sans jamais voir mails ni montants.

Conclure : « Sachez à qui vous parlez et qui vous payez. »

## Si quelque chose casse
- Plus d'alerte ouverte : Bureau simulé > Messagerie > menu **Simuler** > « Faux RIB » (analyse en direct).
- Connexion impossible : utiliser la visite `/visite` en plein écran.
- Pas de clé IA en ligne : l'assistant et les explications répondent par règles (c'est voulu, rien ne casse).
