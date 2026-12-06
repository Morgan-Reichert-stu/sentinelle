import type { Permission } from "@/core/auth/permissions";

/**
 * NAVIGATION DE LA CONSOLE — organisée par question de l'utilisateur :
 *   Accueil        « Est-ce que tout va bien ? »
 *   À traiter      « Qu'est-ce que je dois faire ? »  (une seule boîte)
 *   Partenaires    « Avec qui je travaille ? »
 *   Mon entreprise « Comment mes partenaires me voient ? »
 *   Réglages       « Comment c'est configuré ? »
 *
 * Les outils du quotidien (messagerie, agenda, banque) ne sont pas dans la
 * console : en production ce sont ceux du client ; en démo, le bureau simulé.
 */
export type ModuleDefinition = {
  id: string;
  name: string;
  description: string;
  href: string;
  icon: "LayoutDashboard" | "Inbox" | "Users" | "ShieldCheck" | "Building2" | "Settings" | "Briefcase" | "Bot";
  /** Réservé à certains types d'organisation (partenaires : cabinet, assureur, banque). */
  kinds?: string[];
  permission?: Permission;
  /** Préfixes d'URL qui activent cette entrée (en plus de href). */
  matches?: string[];
};

export const MODULES: ModuleDefinition[] = [
  { id: "dashboard", name: "Accueil", description: "État de la protection", href: "/", icon: "LayoutDashboard" },
  { id: "portfolio", name: "Portefeuille", description: "Mes clients équipés, leur protection, le réseau entre eux", href: "/portefeuille", icon: "Briefcase", kinds: ["accountant", "insurer", "bank"] },
  { id: "inbox", name: "À traiter", description: "Alertes, demandes de confirmation, tâches", href: "/a-traiter", icon: "Inbox", matches: ["/alerts"] },
  { id: "agents", name: "Agents", description: "Ce que font vos agents, en direct", href: "/agents-direct", icon: "Bot" },
  { id: "partners", name: "Partenaires", description: "Fournisseurs et clients, niveau de confiance", href: "/partenaires", icon: "Users", matches: ["/reseau/entreprises", "/annuaire"] },
  { id: "protection", name: "Protection", description: "Base de menaces, domaines surveillés, formations", href: "/protection", icon: "ShieldCheck" },
  { id: "company", name: "Mon entreprise", description: "Ma page certifiée, certification, clients reliés", href: "/reseau", icon: "Building2" },
  { id: "settings", name: "Réglages", description: "Connecteurs, import, règles, équipe", href: "/settings", icon: "Settings", matches: ["/connectors", "/import", "/rules"] },
];
