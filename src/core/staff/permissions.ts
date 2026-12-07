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
  // super-administration
  "staff.manage": "superadmin",
  "sanctions.permanent": "superadmin",
  "killswitch": "superadmin",
  "staff_audit.read": "superadmin",
} as const satisfies Record<string, StaffRole>;

export type StaffPermission = keyof typeof MIN_ROLE;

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
