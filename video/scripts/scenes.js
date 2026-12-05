/**
 * SCÉNARIO DE LA VIDÉO — coordonnées en pixels CSS de la capture (1920×1080).
 *  cam    : images-clés de caméra { t, x, y, w } (zone montrée, ratio 16:9)
 *  rings  : entourages dessinés au trait { t, box:[x1,y1,x2,y2], color, label?, shape? }
 *  cursor : positions du curseur { t, x, y, click? }
 */
window.SCENES = [
  { kind: "intro", dur: 4 },
  { kind: "hook", dur: 4.6 },

  {
    img: "02-signup-siren", dur: 7, kicker: "1 · S'inscrire", title: "Votre entreprise, retrouvée au registre en un clic",
    cam: [{ t: 0, x: 0, y: 0, w: 1920 }, { t: 1.2, x: 0, y: 0, w: 1920 }, { t: 2.4, x: 120, y: 330, w: 900 }],
    cursor: [{ t: 0.6, x: 980, y: 760 }, { t: 1.8, x: 627, y: 493, click: true }, { t: 3.6, x: 640, y: 780 }],
    rings: [
      { t: 2.0, box: [233, 474, 680, 514], color: "#1a56cf" },
      { t: 3.2, box: [233, 550, 680, 707], color: "#0d9488", label: "Trouvée au registre officiel" },
    ],
  },
  {
    img: "11-certification", dur: 6, kicker: "2 · Se certifier", title: "Domaine, IBAN, dirigeant : chaque preuve est vérifiée",
    cam: [{ t: 0, x: 0, y: 0, w: 1920 }, { t: 1.4, x: 0, y: 0, w: 1920 }, { t: 2.6, x: 1180, y: 160, w: 740 }],
    rings: [
      { t: 0.8, box: [290, 226, 1530, 430], color: "#0d9488" },
      { t: 3.0, box: [1556, 226, 1874, 572], color: "#1a56cf", label: "Niveau 2 sur 4" },
    ],
  },
  {
    img: "12-badge", dur: 6.2, kicker: "Le badge vérifié", title: "Un badge pour votre site… impossible à copier",
    cam: [{ t: 0, x: 200, y: 160, w: 1600 }, { t: 1.0, x: 200, y: 160, w: 1600 }, { t: 2.2, x: 1100, y: 250, w: 760 }],
    rings: [
      { t: 2.4, box: [1217, 306, 1470, 365], color: "#0d9488", label: "Sur votre site" },
      { t: 3.8, box: [1217, 410, 1605, 468], color: "#dc2626", label: "Copié ailleurs : il devient rouge" },
    ],
  },

  {
    img: "13-mail-faux-rib", dur: 8.4, kicker: "3 · Protéger", title: "Un faux RIB arrive… Sentinelle le repère avant le virement",
    cam: [{ t: 0, x: 0, y: 0, w: 1920 }, { t: 1.0, x: 0, y: 0, w: 1920 }, { t: 2.0, x: 380, y: 200, w: 1060 }, { t: 5.0, x: 380, y: 200, w: 1060 }, { t: 6.0, x: 1240, y: 170, w: 680 }],
    rings: [
      { t: 0.6, box: [402, 224, 1494, 266], color: "#dc2626" },
      { t: 2.4, box: [455, 334, 765, 362], color: "#dc2626", label: "trr-transport.fr : il manque un « s »" },
      { t: 3.7, box: [455, 525, 742, 578], color: "#dc2626", label: "IBAN lituanien, jamais vu" },
      { t: 6.3, box: [1541, 224, 1895, 388], color: "#dc2626", label: "Risque critique · 86/100" },
    ],
  },
  {
    img: "14-alerte-analyse", dur: 6, kicker: "Double vérification", title: "Un clic : on demande au vrai fournisseur",
    cam: [{ t: 0, x: 600, y: 60, w: 1200 }, { t: 1.2, x: 860, y: 110, w: 860 }],
    cursor: [{ t: 0.5, x: 1500, y: 640 }, { t: 2.2, x: 1282, y: 362, click: true }, { t: 4.0, x: 1300, y: 380 }],
    rings: [{ t: 2.5, box: [959, 343, 1605, 382], color: "#1a56cf", label: "Question envoyée à sa page certifiée" }],
  },
  {
    img: "30-trr-demande", dur: 6, kicker: "Chez le vrai fournisseur", title: "TRR répond : « Ce n'est pas nous »",
    cam: [{ t: 0, x: 700, y: 60, w: 1100 }, { t: 1.2, x: 880, y: 110, w: 800 }],
    cursor: [{ t: 0.5, x: 1500, y: 700 }, { t: 2.6, x: 1047, y: 427, click: true }, { t: 4.2, x: 1060, y: 440 }],
    rings: [
      { t: 1.4, box: [952, 315, 1275, 481], color: "#dc2626", label: "Fraude confirmée, tout le réseau est prévenu" },
    ],
  },

  {
    img: "16-site-copie", dur: 6.6, kicker: "Les faux sites", title: "Un faux site copie le badge ? Il se dénonce tout seul",
    cam: [{ t: 0, x: 0, y: 0, w: 1920 }, { t: 0.9, x: 0, y: 0, w: 1920 }, { t: 1.9, x: 0, y: 560, w: 1000 }, { t: 3.2, x: 0, y: 560, w: 1000 }, { t: 4.2, x: 1150, y: 700, w: 760 }],
    cursor: [{ t: 4.0, x: 1300, y: 760 }, { t: 5.2, x: 1520, y: 918, click: true }],
    rings: [
      { t: 0.5, box: [112, 112, 373, 136], color: "#dc2626", label: "trr-transport.fr" },
      { t: 2.1, box: [60, 715, 460, 800], color: "#dc2626", label: "« Nouvel » IBAN lituanien" },
      { t: 4.4, box: [1406, 888, 1875, 948], color: "#dc2626" },
    ],
  },
  {
    img: "04-fiche-alerte", dur: 4.4, kicker: "La fiche officielle", title: "Le visiteur est prévenu avant de payer",
    cam: [{ t: 0, x: 380, y: 0, w: 1200 }, { t: 1.0, x: 560, y: 60, w: 820 }],
    rings: [{ t: 1.2, box: [601, 94, 1319, 289], color: "#dc2626" }],
  },

  {
    img: "18-equipe", dur: 6, kicker: "4 · L'équipe", title: "Congés, déplacements, plafonds : synchronisés depuis votre logiciel RH",
    cam: [{ t: 0, x: 500, y: 0, w: 1300 }, { t: 1.2, x: 1000, y: 470, w: 700 }],
    rings: [{ t: 1.6, box: [1095, 534, 1625, 827], color: "#1a56cf", label: "Une demande « du dirigeant » en congés ? Signal fort" }],
  },
  {
    img: "14-alerte-analyse", dur: 4.4, kicker: "Les bons destinataires", title: "La bonne alerte, à la bonne personne",
    cam: [{ t: 0, x: 860, y: 110, w: 860 }, { t: 1.0, x: 880, y: 520, w: 820 }],
    rings: [{ t: 1.3, box: [932, 632, 1632, 771], color: "#0d9488", label: "Absent ? Son responsable prend le relais" }],
  },

  {
    img: "19-indicateurs", dur: 6, kicker: "5 · La base de menaces", title: "Chaque fraude signalée protège tout le réseau",
    cam: [{ t: 0, x: 0, y: 0, w: 1920 }, { t: 1.0, x: 0, y: 0, w: 1920 }, { t: 2.0, x: 260, y: 290, w: 1100 }, { t: 3.6, x: 260, y: 290, w: 1100 }, { t: 4.6, x: 240, y: 440, w: 1060 }],
    rings: [{ t: 2.2, box: [290, 325, 674, 449], color: "#dc2626", label: "39 fraudes confirmées" }],
  },
  {
    img: "10-accueil", dur: 5, kicker: "Tous les jours", title: "Votre score de résilience, et quoi faire ensuite",
    cam: [{ t: 0, x: 0, y: 0, w: 1920 }, { t: 1.0, x: 0, y: 0, w: 1920 }, { t: 2.0, x: 1100, y: 40, w: 800 }],
    rings: [
      { t: 0.7, box: [309, 248, 1669, 293], color: "#ffffff" },
      { t: 2.4, box: [1695, 113, 1854, 313], color: "#0d9488", label: "Résilience 37/100" },
    ],
  },

  { kind: "outro", dur: 5.4 },
];
