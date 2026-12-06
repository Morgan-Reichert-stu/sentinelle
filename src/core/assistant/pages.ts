/**
 * PAGES DE L'APPLICATION que l'assistant peut proposer d'ouvrir (liste fermée :
 * l'assistant ne peut envoyer que vers ces adresses internes). Logique pure, testable.
 */
export type AppPage = { href: string; label: string; what: string; keys: RegExp };

export const APP_PAGES: AppPage[] = [
  { href: "/a-traiter", label: "À traiter", what: "Les alertes, demandes et tâches en attente, le plus urgent en premier.", keys: /[àa] traiter|alerte|en attente|urgent|demande/ },
  { href: "/verifier", label: "Vérifier", what: "Vérifier un IBAN, une adresse mail, un numéro ou un site avant de payer ou de répondre.", keys: /v[ée]rifi|contr[ôo]ler|iban|rib|num[ée]ro|site/ },
  { href: "/urgence", label: "J'ai payé un fraudeur", what: "La procédure d'urgence : rappel des fonds, preuves, plainte.", keys: /urgence|pay[ée] un fraudeur|d[ée]j[àa] pay|rappel des fonds|plainte/ },
  { href: "/partenaires", label: "Partenaires", what: "Vos fournisseurs et clients, leur statut dans le réseau, les invitations.", keys: /partenaire|fournisseur|client|tiers|invit/ },
  { href: "/annuaire", label: "Annuaire", what: "Retrouver une entreprise par nom, SIREN ou domaine.", keys: /annuaire|siren|trouver une entreprise|chercher une entreprise/ },
  { href: "/protection", label: "Base de menaces", what: "Chercher ou signaler un IBAN, un domaine, un mail ou un numéro frauduleux.", keys: /menace|signal|liste noire|frauduleu/ },
  { href: "/protection/domaines", label: "Domaines surveillés", what: "Les adresses qui imitent la vôtre.", keys: /domaine|sosie|imit/ },
  { href: "/protection/formations", label: "Formations", what: "Le cas de la semaine et des modules courts avec quiz.", keys: /formation|former|quiz|apprendre|sensibilis/ },
  { href: "/reseau", label: "Mon entreprise", what: "Votre page certifiée, vos clients reliés, vos notifications.", keys: /mon entreprise|ma page|ma fiche/ },
  { href: "/reseau/certification", label: "Certification", what: "Les 5 étapes pour passer du Niveau 1 au Niveau 4, et le changement de RIB certifié.", keys: /certifi|niveau|mon (nouveau )?rib|changer (de |mon )?(rib|iban)/ },
  { href: "/reseau/badge", label: "Badge pour mon site", what: "Le badge « Entreprise vérifiée » à coller sur votre site.", keys: /badge/ },
  { href: "/connectors", label: "Connecteurs", what: "Brancher la messagerie, la banque, la comptabilité.", keys: /connect|messagerie|gmail|outlook|banque en ligne|brancher/ },
  { href: "/import", label: "Import", what: "Importer le FEC de la comptabilité pour retrouver vos fournisseurs.", keys: /import|fec|fichier comptable/ },
  { href: "/rules", label: "Règles de détection", what: "Le niveau de vigilance, les règles, et les propositions de l'agent entraîné sur vos données.", keys: /r[èe]gle|seuil|vigilance|sensibilit|entra[îi]n/ },
  { href: "/settings/equipe", label: "Équipe", what: "Membres, plafonds de validation, absences, destinataires des alertes.", keys: /[ée]quipe|absence|cong[ée]|plafond|r[ôo]le|destinataire|coll[èe]gue/ },
  { href: "/settings", label: "Réglages", what: "Tous les réglages.", keys: /r[ée]glage|param[èe]tre/ },
  { href: "/guide", label: "Que faire si… ?", what: "Le guide public : chaque arnaque expliquée simplement.", keys: /guide|que faire|arnaque|comprendre/ },
];

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

/** Les pages qui correspondent à une demande, la meilleure d'abord. */
export function findPages(query: string, max = 3): AppPage[] {
  const q = query.toLowerCase();
  const n = norm(query);
  return APP_PAGES.map((p) => ({ p, s: (p.keys.test(q) ? 3 : 0) + (n.includes(norm(p.label)) ? 2 : 0) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, max)
    .map((x) => x.p);
}

export const isAppHref = (href: string) => APP_PAGES.some((p) => p.href === href) || /^\/(a-traiter\?item=alert:[0-9a-f-]{36}|guide\/[a-z-]+)$/.test(href);
