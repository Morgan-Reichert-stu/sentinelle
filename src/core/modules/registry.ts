import type { Permission } from "@/core/auth/permissions";

/**
 * REGISTRE DES MODULES de la console Sentinelle. La navigation et les droits
 * d'accès se construisent à partir d'ici. Ajouter un module = une entrée.
 *
 * Les outils "du quotidien" (messagerie, agenda, banque) ne font PAS partie de
 * la console : en production, ce sont les outils existants du client. Pour la
 * démo, ils vivent dans le bureau simulé (/demo).
 */
export type ModuleDefinition = {
  id: string;
  name: string;
  description: string;
  href: string;
  icon: "LayoutDashboard" | "ShieldAlert" | "Users" | "Plug" | "SlidersHorizontal" | "Upload" | "Settings" | "Network";
  permission?: Permission;
  section: "main" | "security" | "admin";
};

export const MODULES: ModuleDefinition[] = [
  { id: "dashboard", name: "Accueil", description: "Vue d'ensemble de la sécurité", href: "/", icon: "LayoutDashboard", section: "main" },
  { id: "alerts", name: "Alertes", description: "Situations à vérifier et historique", href: "/alerts", icon: "ShieldAlert", section: "main" },
  { id: "tiers", name: "Tiers de confiance", description: "Fiches d'identité des fournisseurs et clients", href: "/tiers", icon: "Users", section: "main" },
  { id: "network", name: "Réseau", description: "Partenaires certifiés et vérifications", href: "/reseau", icon: "Network", section: "main" },
  { id: "connectors", name: "Connecteurs", description: "Brancher vos outils existants", href: "/connectors", icon: "Plug", section: "security" },
  { id: "rules", name: "Règles", description: "Comment Sentinelle évalue le risque", href: "/rules", icon: "SlidersHorizontal", section: "security" },
  { id: "import", name: "Importer", description: "Reprendre vos données existantes", href: "/import", icon: "Upload", permission: "finance.write", section: "security" },
  { id: "settings", name: "Paramètres", description: "Équipe, hiérarchie", href: "/settings", icon: "Settings", section: "admin" },
];
