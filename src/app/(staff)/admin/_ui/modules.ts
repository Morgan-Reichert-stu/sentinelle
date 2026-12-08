import type { StaffPermission } from "@/core/staff/permissions";

/**
 * ORGANISATION DE LA CONSOLE : neuf espaces, un par métier, chacun avec ses outils.
 *  Accueil · Réseau · Assistance · Modération · Communauté · Activité · Conformité · Exploitation · Administration
 * Chaque outil déclare le droit nécessaire : les menus ne montrent que ce que le membre peut ouvrir,
 * et chaque page revérifie elle-même ce droit (requireStaff).
 */
export type IconKey =
  | "home" | "building" | "users" | "badge" | "clock" | "merge"
  | "ticket" | "calendar" | "template"
  | "flag" | "database" | "bell" | "scale" | "sliders"
  | "megaphone" | "poll" | "sparkles" | "signal"
  | "chart" | "list" | "cpu" | "eye"
  | "shield" | "lock" | "download"
  | "bug" | "heart" | "power"
  | "team" | "key" | "check" | "fingerprint";

export type Tool = { href: string; label: string; description: string; permission: StaffPermission; icon: IconKey };
export type Module = { key: string; label: string; description: string; tools: Tool[] };

export const MODULES: Module[] = [
  {
    key: "home",
    label: "Accueil",
    description: "Ce qui attend une décision, les chiffres clés et l'activité récente.",
    tools: [{ href: "/admin", label: "Tableau de bord", description: "Tâches en attente, indicateurs, fréquentation et dernières actions.", permission: "overview.read", icon: "home" }],
  },
  {
    key: "network",
    label: "Réseau",
    description: "Les entreprises, leurs utilisateurs et les partenaires qui les inscrivent.",
    tools: [
      { href: "/admin/reseau", label: "Entreprises", description: "Recherche, niveau de certification, sanctions, fiche complète.", permission: "orgs.read", icon: "building" },
      { href: "/admin/membres", label: "Utilisateurs", description: "Comptes des entreprises : rôle, dernière connexion, double authentification.", permission: "members.read", icon: "users" },
      { href: "/admin/partenaires", label: "Agréments partenaires", description: "Candidatures des banques, cabinets et assureurs, vérifiées dans les registres.", permission: "partners.review", icon: "badge" },
      { href: "/admin/liste-attente", label: "Liste d'attente", description: "Entreprises qui attendent d'être inscrites, par partenaire cité.", permission: "waitlist.read", icon: "clock" },
      { href: "/admin/reseau/operations", label: "Doublons et transferts", description: "Fusionner deux fiches, transférer un espace, historique des niveaux.", permission: "orgs.merge", icon: "merge" },
    ],
  },
  {
    key: "support",
    label: "Assistance",
    description: "Demandes des clients (bugs, signalements, contact) et permanences de l'équipe.",
    tools: [
      { href: "/admin/tickets", label: "Tickets", description: "File des demandes : attribution, priorité, échéance, conversation, notes internes.", permission: "tickets.read", icon: "ticket" },
      { href: "/admin/permanences", label: "Permanences", description: "Qui est de garde, planning des créneaux, présence affichée à la communauté.", permission: "shifts.take", icon: "calendar" },
      { href: "/admin/tickets/modeles", label: "Réponses types", description: "Réponses toutes faites et liens vers l'aide.", permission: "tickets.templates", icon: "template" },
    ],
  },
  {
    key: "moderation",
    label: "Modération",
    description: "Signalements, base de menaces, alertes du réseau, sanctions et leurs appels.",
    tools: [
      { href: "/admin/moderation", label: "File de modération", description: "Signalements des robots, de la communauté et de l'équipe, à examiner.", permission: "moderation.read", icon: "flag" },
      { href: "/admin/menaces", label: "Base de menaces", description: "Identifiants signalés ou confirmés, contestations et retraits.", permission: "threats.read", icon: "database" },
      { href: "/admin/alertes", label: "Alertes du réseau", description: "Alertes levées chez les clients (gravité, statut, sans contenu des mails).", permission: "alerts.read", icon: "bell" },
      { href: "/admin/appels", label: "Appels des sanctions", description: "Contestations de sanctions, tranchées par un autre membre que l'auteur.", permission: "moderation.read", icon: "scale" },
      { href: "/admin/moderation/regles", label: "Modèles et escalade", description: "Modèles de décisions et de motifs, seuils d'escalade automatiques.", permission: "moderation.read", icon: "sliders" },
    ],
  },
  {
    key: "community",
    label: "Communauté",
    description: "Ce que l'on dit aux clients et ce qu'on leur demande.",
    tools: [
      { href: "/admin/annonces", label: "Annonces", description: "Bandeaux d'information pour tous les clients ou un public ciblé.", permission: "announcements.manage", icon: "megaphone" },
      { href: "/admin/consultations", label: "Consultations", description: "Sondages et formulaires auprès des entreprises et partenaires, résultats agrégés.", permission: "surveys.read", icon: "poll" },
      { href: "/admin/nouveautes", label: "Notes de version", description: "Nouveautés publiées sur le site et dans les consoles.", permission: "releases.manage", icon: "sparkles" },
      { href: "/admin/incidents", label: "État du service", description: "Incidents en cours, mises à jour publiques et bilans.", permission: "incidents.manage", icon: "signal" },
    ],
  },
  {
    key: "activity",
    label: "Activité",
    description: "Fréquentation du site et traces de ce qui s'y passe.",
    tools: [
      { href: "/admin/activite", label: "Statistiques", description: "Pages vues par espace, connexions, inscriptions, appels d'API, par jour.", permission: "activity.read", icon: "chart" },
      { href: "/admin/logs?tab=audit", label: "Audit des entreprises", description: "Toutes les actions faites dans les espaces clients.", permission: "logs.read", icon: "list" },
      { href: "/admin/logs?tab=analyses", label: "Traitements d'analyse", description: "Événements analysés, en attente ou en échec.", permission: "logs.read", icon: "cpu" },
      { href: "/admin/logs?tab=equipe", label: "Journal de l'équipe", description: "Chaque consultation et action des membres de l'équipe (ajout seul).", permission: "staff_audit.read", icon: "eye" },
    ],
  },
  {
    key: "compliance",
    label: "Conformité",
    description: "Sécurité de la plateforme et obligations légales.",
    tools: [
      { href: "/admin/logs?tab=securite", label: "Sécurité de la plateforme", description: "Pièges déclenchés, réseaux bannis, événements du bouclier.", permission: "logs.read", icon: "shield" },
      { href: "/admin/rgpd", label: "Demandes RGPD", description: "Demandes d'accès et d'effacement, délai légal d'un mois suivi.", permission: "privacy.requests", icon: "lock" },
      { href: "/admin/logs/export", label: "Exports légaux", description: "Export horodaté et journalisé des journaux, pour une demande légale.", permission: "logs.export", icon: "download" },
    ],
  },
  {
    key: "ops",
    label: "Exploitation",
    description: "Bugs, santé technique et coupe-circuits.",
    tools: [
      { href: "/admin/bugs", label: "Bugs signalés", description: "Signalements des utilisateurs avec le contexte anonymisé.", permission: "bugs.read", icon: "bug" },
      { href: "/admin/sante", label: "Santé du système", description: "Files de traitement, tâches planifiées, configuration.", permission: "health.read", icon: "heart" },
      { href: "/admin/fonctions", label: "Fonctions et coupe-circuits", description: "Activer, couper ou passer en lecture seule une fonction du produit.", permission: "features.manage", icon: "power" },
    ],
  },
  {
    key: "admin",
    label: "Administration",
    description: "L'équipe Sentinelle, ses droits et ses décisions à deux.",
    tools: [
      { href: "/admin/equipe", label: "Équipe Sentinelle", description: "Membres de l'équipe, niveaux, retrait d'accès.", permission: "staff.manage", icon: "team" },
      { href: "/admin/droits", label: "Rôles et droits", description: "Matrice des droits par niveau, et vos propres droits.", permission: "overview.read", icon: "key" },
      { href: "/admin/validations", label: "Doubles validations", description: "Actions lourdes qui attendent l'accord d'un second membre.", permission: "pending.approve", icon: "check" },
      { href: "/admin/acces", label: "Revue des accès", description: "Revue trimestrielle, restriction par adresse IP, accès d'urgence temporaire.", permission: "access.review", icon: "fingerprint" },
    ],
  },
];

/** Actions rapides du bouton « Agir » de la barre de navigation (selon les droits). */
export const QUICK_ACTIONS: { href: string; label: string; hint: string; permission: StaffPermission }[] = [
  { href: "/admin/tickets?vue=moi", label: "Mes tickets", hint: "Les demandes qui vous sont attribuées", permission: "tickets.read" },
  { href: "/admin/permanences", label: "Prendre une permanence", hint: "Apparaître comme disponible auprès des clients", permission: "shifts.take" },
  { href: "/admin/annonces", label: "Publier une annonce", hint: "Bandeau pour tous ou un public ciblé", permission: "announcements.manage" },
  { href: "/admin/incidents", label: "Déclarer un incident", hint: "Met à jour la page publique d'état du service", permission: "incidents.manage" },
  { href: "/admin/consultations", label: "Lancer une consultation", hint: "Demander l'avis de la communauté", permission: "surveys.manage" },
];
