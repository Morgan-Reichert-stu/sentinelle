/**
 * MATRICE DES DROITS DE L'ÉQUIPE SENTINELLE (console /admin).
 * Quatre niveaux ordonnés : support < moderator < admin < superadmin. Chaque niveau hérite du précédent.
 * Vérifiée dans CHAQUE page et CHAQUE action serveur (requireStaff / runStaffAction), jamais seulement dans l'interface.
 */
export const STAFF_ROLES = ["support", "moderator", "admin", "superadmin"] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];

export const STAFF_ROLE_LABELS: Record<StaffRole, string> = {
  support: "Support",
  moderator: "Modération",
  admin: "Administration",
  superadmin: "Super-administration",
};

export const rank = (role: StaffRole) => STAFF_ROLES.indexOf(role);

/** Niveau minimal requis pour chaque droit. */
const MIN_ROLE = {
  // support : lecture et tri
  "overview.read": "support",
  "orgs.read": "support",
  "members.read": "support",
  "alerts.read": "support",
  "bugs.read": "support",
  "bugs.triage": "support",
  "logs.read": "support",
  "health.read": "support",
  "threats.read": "support",
  "activity.read": "support", // statistiques d'activité agrégées (aucune donnée personnelle)
  "tickets.read": "support", // tickets d'assistance (bugs, signalements, contact)
  "tickets.reply": "support", // répondre au client, note interne
  "shifts.take": "support", // prendre une permanence (visible par la communauté)
  "surveys.read": "support", // résultats agrégés des consultations
  "tickets.assign": "moderator", // attribuer, changer priorité et échéance
  "orgs.lock": "moderator", // verrouiller la fiche publique d'une entreprise contestée
  // modération
  "moderation.read": "moderator",
  "moderation.manage": "moderator",
  "flags.create": "moderator",
  "bots.run": "moderator",
  "sanctions.minor": "moderator", // avertissement, réseau restreint
  "threats.moderate": "moderator", // contestations, retrait, signalement manuel
  // administration
  "sanctions.major": "admin", // suspension, bannissement temporaire
  "sanctions.lift": "admin",
  "security.unban": "admin",
  "announcements.manage": "admin",
  "features.manage": "admin",
  "members.manage": "admin", // désactiver un membre, réinitialiser la double authentification
  "pending.approve": "admin", // seconde validation (quatre yeux)
  "partners.review": "admin", // agrément des partenaires (banques, cabinets, assureurs), vérifié à la main
  "waitlist.read": "admin", // liste d'attente des entreprises (lecture, export)
  "tickets.edit": "admin", // modifier, fusionner, supprimer, rouvrir un ticket
  "tickets.templates": "admin", // réponses types et modèles de décision
  "shifts.manage": "admin", // planning des permanences
  "surveys.manage": "admin", // lancer, fermer une consultation
  "releases.manage": "admin", // notes de version (Nouveautés)
  "incidents.manage": "admin", // incidents et page publique d'état du service
  "appeals.decide": "admin", // trancher l'appel d'une sanction (jamais l'auteur de la sanction)
  "escalation.manage": "admin", // seuils d'escalade automatiques
  "orgs.merge": "admin", // fusionner des doublons
  "orgs.transfer": "admin", // transférer la propriété d'un espace
  "privacy.requests": "admin", // demandes RGPD (accès, effacement) et délais
  "logs.export": "admin", // export des journaux (réquisition, demande légale)
  // super-administration
  "staff.manage": "superadmin",
  "sanctions.permanent": "superadmin",
  "killswitch": "superadmin",
  "staff_audit.read": "superadmin",
  "access.review": "superadmin", // revue des accès, restriction IP, accès d'urgence temporaire
} as const satisfies Record<string, StaffRole>;

export type StaffPermission = keyof typeof MIN_ROLE;

export const minRole = (permission: StaffPermission): StaffRole => MIN_ROLE[permission];

/** Ce que permet chaque niveau, en une phrase (affiché dans Administration > Rôles et droits). */
export const STAFF_ROLE_SUMMARY: Record<StaffRole, string> = {
  support: "Consulte et trie : réseau, utilisateurs, alertes, bugs, journaux, santé, statistiques. Ne sanctionne pas, ne modifie rien chez les clients.",
  moderator: "Support + traite la file de modération et la base de menaces, pose les sanctions légères (avertissement, réseau restreint), lance les robots.",
  admin: "Modération + agrée les partenaires, lit la liste d'attente, suspend et bannit temporairement, gère annonces et fonctions, donne la seconde validation.",
  superadmin: "Administration + gère l'équipe Sentinelle, bannit définitivement, coupe un service entier, lit le journal de l'équipe.",
};

/** Droits regroupés par domaine, avec un libellé lisible (même ordre que dans la console). */
export const PERMISSION_GROUPS: { domain: string; items: { key: StaffPermission; label: string }[] }[] = [
  {
    domain: "Tableau de bord et statistiques",
    items: [
      { key: "overview.read", label: "Voir le tableau de bord" },
      { key: "activity.read", label: "Voir les statistiques d'activité du site" },
    ],
  },
  {
    domain: "Réseau",
    items: [
      { key: "orgs.read", label: "Consulter les entreprises et leur fiche" },
      { key: "members.read", label: "Consulter les utilisateurs" },
      { key: "members.manage", label: "Désactiver un utilisateur, réinitialiser sa double authentification" },
      { key: "partners.review", label: "Agréer ou refuser les partenaires (banques, cabinets, assureurs)" },
      { key: "waitlist.read", label: "Lire et exporter la liste d'attente" },
      { key: "orgs.lock", label: "Verrouiller la fiche publique d'une entreprise contestée" },
      { key: "orgs.merge", label: "Fusionner des doublons" },
      { key: "orgs.transfer", label: "Transférer la propriété d'un espace" },
    ],
  },
  {
    domain: "Confiance et sécurité",
    items: [
      { key: "alerts.read", label: "Consulter les alertes du réseau" },
      { key: "threats.read", label: "Consulter la base de menaces" },
      { key: "moderation.read", label: "Voir la file de modération" },
      { key: "moderation.manage", label: "Traiter les signalements" },
      { key: "flags.create", label: "Créer un signalement à la main" },
      { key: "bots.run", label: "Lancer les robots de modération" },
      { key: "threats.moderate", label: "Contestations, retraits et signalements manuels de menaces" },
      { key: "sanctions.minor", label: "Sanctions légères : avertissement, réseau restreint" },
      { key: "sanctions.major", label: "Suspendre, bannir temporairement" },
      { key: "sanctions.lift", label: "Lever une suspension ou un bannissement" },
      { key: "sanctions.permanent", label: "Bannir définitivement (avec seconde validation)" },
      { key: "security.unban", label: "Lever le bannissement d'un réseau" },
      { key: "pending.approve", label: "Donner la seconde validation (quatre yeux)" },
      { key: "appeals.decide", label: "Trancher l'appel d'une sanction (jamais celui qui l'a posée)" },
      { key: "escalation.manage", label: "Régler les seuils d'escalade automatiques" },
    ],
  },
  {
    domain: "Assistance",
    items: [
      { key: "tickets.read", label: "Lire les tickets" },
      { key: "tickets.reply", label: "Répondre aux clients, écrire une note interne" },
      { key: "tickets.assign", label: "Attribuer un ticket, changer sa priorité ou son échéance" },
      { key: "tickets.edit", label: "Modifier, fusionner, supprimer ou rouvrir un ticket" },
      { key: "tickets.templates", label: "Gérer les réponses types et les modèles de décision" },
      { key: "shifts.take", label: "Prendre une permanence (visible par la communauté)" },
      { key: "shifts.manage", label: "Organiser le planning des permanences" },
    ],
  },
  {
    domain: "Communauté",
    items: [
      { key: "surveys.read", label: "Lire les résultats des consultations" },
      { key: "surveys.manage", label: "Lancer ou fermer une consultation" },
      { key: "releases.manage", label: "Publier les notes de version" },
      { key: "incidents.manage", label: "Déclarer un incident, mettre à jour l'état du service" },
    ],
  },
  {
    domain: "Activité et audit",
    items: [
      { key: "logs.read", label: "Lire les journaux (sécurité, audit des entreprises, analyses)" },
      { key: "staff_audit.read", label: "Lire le journal de l'équipe Sentinelle" },
      { key: "logs.export", label: "Exporter les journaux pour une demande légale" },
      { key: "privacy.requests", label: "Traiter les demandes RGPD (accès, effacement)" },
    ],
  },
  {
    domain: "Exploitation",
    items: [
      { key: "bugs.read", label: "Lire les bugs signalés" },
      { key: "bugs.triage", label: "Trier les bugs" },
      { key: "health.read", label: "Voir la santé du système" },
      { key: "announcements.manage", label: "Publier des annonces" },
      { key: "features.manage", label: "Activer ou couper une fonction" },
      { key: "killswitch", label: "Couper un service entier (avec seconde validation)" },
    ],
  },
  {
    domain: "Administration",
    items: [
      { key: "staff.manage", label: "Ajouter, changer de niveau ou retirer un membre de l'équipe" },
      { key: "access.review", label: "Revue des accès, restriction par IP, accès d'urgence temporaire" },
    ],
  },
];

export function can(role: StaffRole | null | undefined, permission: StaffPermission): boolean {
  if (!role || !STAFF_ROLES.includes(role)) return false;
  return rank(role) >= rank(MIN_ROLE[permission]);
}

/** Peut-on agir sur ce membre de l'équipe ? Jamais sur soi-même, jamais sur un niveau égal ou supérieur. */
export function canActOnStaff(actor: { userId: string; role: StaffRole }, target: { userId: string; role: StaffRole }): boolean {
  if (actor.userId === target.userId) return false;
  return can(actor.role, "staff.manage") && rank(target.role) < rank(actor.role);
}

/** Rôles qu'un membre de l'équipe peut attribuer : strictement inférieurs au sien. */
export function assignableRoles(role: StaffRole): StaffRole[] {
  if (!can(role, "staff.manage")) return [];
  return STAFF_ROLES.filter((r) => rank(r) < rank(role));
}

/** Sanctions : droit requis selon la gravité (le bannissement sans fin passe aussi par la double validation). */
export const SANCTION_KINDS = ["warning", "network_restricted", "suspended", "banned"] as const;
export type SanctionKind = (typeof SANCTION_KINDS)[number];

export const SANCTION_LABELS: Record<SanctionKind, string> = {
  warning: "Avertissement",
  network_restricted: "Réseau restreint",
  suspended: "Suspension (lecture seule)",
  banned: "Bannissement",
};

export function sanctionPermission(kind: SanctionKind, permanent: boolean): StaffPermission {
  if (kind === "banned" && permanent) return "sanctions.permanent";
  if (kind === "suspended" || kind === "banned") return "sanctions.major";
  return "sanctions.minor";
}

export function liftPermission(kind: SanctionKind): StaffPermission {
  return kind === "suspended" || kind === "banned" ? "sanctions.lift" : "sanctions.minor";
}
