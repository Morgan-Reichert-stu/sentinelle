/**
 * Hiérarchie des rôles et permissions. Source unique de vérité côté application
 * (la RLS en base applique les mêmes principes côté données).
 */
export const ROLES = ["owner", "admin", "manager", "accountant", "employee", "viewer"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  owner: "Dirigeant",
  admin: "Administrateur",
  manager: "Responsable",
  accountant: "Comptable",
  employee: "Collaborateur",
  viewer: "Lecture seule",
};

/** Plus le rang est bas, plus le rôle est élevé dans la hiérarchie. */
export const ROLE_RANK: Record<Role, number> = {
  owner: 0,
  admin: 1,
  manager: 2,
  accountant: 3,
  employee: 4,
  viewer: 5,
};

export const PERMISSIONS = {
  "team.manage": ["owner", "admin"],
  "settings.manage": ["owner", "admin"],
  "rules.manage": ["owner", "admin"],
  "audit.read": ["owner", "admin"],
  "finance.read": ["owner", "admin", "manager", "accountant", "viewer"],
  "finance.write": ["owner", "admin", "manager", "accountant"],
  "payment.approve": ["owner", "admin", "manager"],
  "mail.read": ["owner", "admin", "manager", "accountant", "employee"],
  "contacts.write": ["owner", "admin", "manager", "accountant", "employee"],
  "calendar.write": ["owner", "admin", "manager", "accountant", "employee"],
  "alerts.resolve": ["owner", "admin", "manager", "accountant", "employee"],
  "network.manage": ["owner", "admin"],
  "network.invite": ["owner", "admin", "manager", "accountant"],
  "network.respond": ["owner", "admin", "manager", "accountant"],
  "network.request": ["owner", "admin", "manager", "accountant", "employee"],
} as const satisfies Record<string, readonly Role[]>;

export type Permission = keyof typeof PERMISSIONS;

export function can(role: Role, permission: Permission): boolean {
  return (PERMISSIONS[permission] as readonly Role[]).includes(role);
}

/** Un membre peut-il gérer un autre membre ? (strictement supérieur dans la hiérarchie) */
export function outranks(a: Role, b: Role): boolean {
  return ROLE_RANK[a] < ROLE_RANK[b];
}
