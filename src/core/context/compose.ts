/**
 * CONTEXTE CLIENT — mise en fiches. Logique pure : des faits rassemblés → des fiches courtes,
 * en français, cherchables. Aucune lecture ni écriture en base ici.
 * Règles : jamais d'IBAN complet, jamais de contenu de mail, et seulement ce qui aide à juger une situation.
 */
export type Dimension = "identite" | "juridique" | "activite" | "finances" | "equipe" | "reseau" | "securite" | "conformite";

export const DIMENSIONS: { id: Dimension; label: string; hint: string }[] = [
  { id: "identite", label: "Identité", hint: "Qui est l'entreprise, niveau de certification, domaines officiels." },
  { id: "juridique", label: "Juridique", hint: "Registre, forme, annonces légales, TVA." },
  { id: "activite", label: "Activité", hint: "Métier, taille, fournisseurs et clients habituels." },
  { id: "finances", label: "Finances", hint: "Paiements habituels, montants, comptes, factures." },
  { id: "equipe", label: "Équipe", hint: "Qui valide quoi, plafonds, absences à venir." },
  { id: "reseau", label: "Réseau", hint: "Partenaires reliés et certifiés sur Sentinelle." },
  { id: "securite", label: "Sécurité", hint: "Alertes récentes, attaques reçues, surveillance, formation." },
  { id: "conformite", label: "Conformité", hint: "Obligations légales qui touchent les paiements." },
];

export type Chunk = { dimension: Dimension; key: string; title: string; body: string; facts: Record<string, unknown>; source: string };

export type ContextFacts = {
  now: Date;
  org: {
    name: string; siren: string | null; vat: string | null; address: string | null; country: string | null; website: string | null;
    emailDomains: string[]; certificationLevel: number; registryVerified: boolean; representativeVerified: boolean;
    description: string | null; paymentTerms: string | null; securityPolicy: string | null; alertThreshold: number; kind: string;
  };
  registry: { legalForm: string; activity: string; createdOn: string; source: string } | null;
  directory: { nafCode: string | null; sizeCategory: string | null; employeesBand: string | null; city: string | null } | null;
  legal: { severity: "none" | "info" | "warning" | "danger"; summary: string | null; simulated: boolean } | null;
  vat: { status: string } | null;
  counterparties: { suppliers: number; customers: number; trusted: number; suspicious: number };
  topSuppliers: { name: string; payments: number; total: number; median: number }[];
  payments: { count90: number; total90: number; median90: number; max90: number; foreignIban90: number; pending: number };
  invoices: { received90: number; issued90: number; einvoice90: number; overdueIssued: number };
  ownAccounts: { count: number; verified: number; countries: string[] };
  team: { active: number; roles: Record<string, number>; approvers: { name: string; role: string; limit: number }[]; absences30: { name: string; kind: string; from: string; to: string }[] };
  network: { suppliersLinked: number; customersLinked: number; certifiedSuppliers: number };
  security: { alerts90: number; open: number; fraud90: number; byCategory: Record<string, number>; attackTypes: { id: string; name: string; count: number }[]; lookalikes: number; trainedMembers: number; trainings90: number };
  retentionDays: number;
};

const eur = (n: number) => `${Math.round(n).toLocaleString("fr-FR")} €`;
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n > 1 ? many : one}`;
const day = (d: string) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "long" });
const ROLES: Record<string, string> = { owner: "dirigeant", admin: "administrateur", accountant: "comptable", manager: "responsable", employee: "collaborateur", viewer: "lecteur" };
const CATEGORIES: Record<string, string> = { fake_rib: "faux changement de RIB", ceo_fraud: "fraude au président", phishing: "hameçonnage", lookalike: "domaine sosie", partner_request: "demande d'un partenaire" };
const SIZE: Record<string, string> = { PME: "PME", ETI: "ETI (entreprise de taille intermédiaire)", GE: "grande entreprise" };

export function composeChunks(f: ContextFacts): Chunk[] {
  const c: Chunk[] = [];
  const add = (dimension: Dimension, key: string, title: string, lines: (string | number | null | false | undefined)[], facts: Record<string, unknown>, source: string) => {
    const body = lines.filter((l): l is string => typeof l === "string" && l.length > 0).join(" ");
    if (body) c.push({ dimension, key, title, body, facts, source });
  };
  const o = f.org;

  // --- Identité -------------------------------------------------------------
  add("identite", "identite.fiche", `Identité de ${o.name}`, [
    `${o.name}${o.siren ? `, SIREN ${o.siren}` : ""}${o.address ? `, ${o.address}` : ""}.`,
    o.kind !== "company" && `Type d'espace : ${o.kind === "accountant" ? "cabinet d'expertise comptable" : o.kind === "insurer" ? "assureur ou courtier" : o.kind === "bank" ? "banque" : o.kind}.`,
    `Niveau de certification Sentinelle : ${o.certificationLevel}/4${o.registryVerified ? ", entreprise retrouvée au registre" : ""}${o.representativeVerified ? ", dirigeant vérifié" : ""}.`,
    o.emailDomains.length ? `Domaines officiels de messagerie : ${o.emailDomains.join(", ")}. Un mail qui se réclame de l'entreprise depuis un autre domaine est suspect.` : "Aucun domaine de messagerie déclaré.",
    o.website && `Site officiel : ${o.website}.`,
    o.description && `Présentation : ${o.description.slice(0, 300)}`,
  ], { siren: o.siren, level: o.certificationLevel, domains: o.emailDomains }, "Sentinelle (fiche de l'entreprise)");

  // --- Juridique ------------------------------------------------------------
  if (f.registry || o.siren) add("juridique", "juridique.registre", "Registre et forme juridique", [
    f.registry ? `${f.registry.legalForm}, créée le ${new Date(f.registry.createdOn).toLocaleDateString("fr-FR")}, activité déclarée : ${f.registry.activity}.` : `SIREN ${o.siren} non retrouvé au registre.`,
    o.vat && `Numéro de TVA intracommunautaire : ${o.vat}${f.vat ? ` (${f.vat.status === "valid" ? "valide au registre européen VIES" : f.vat.status === "simulated" ? "vérification simulée en démo" : f.vat.status === "invalid" ? "refusé par VIES" : "VIES indisponible"})` : ""}.`,
  ], { legalForm: f.registry?.legalForm ?? null, createdOn: f.registry?.createdOn ?? null, vat: o.vat, vatStatus: f.vat?.status ?? null }, f.registry?.source === "demo" ? "Registre de démonstration" : "Registre national des entreprises (Sirene)");
  if (f.legal) add("juridique", "juridique.annonces", "Annonces légales (BODACC)", [
    f.legal.summary ? `Dernière annonce notable : ${f.legal.summary}.` : "Aucune procédure collective, radiation ni modification récente publiée.",
    f.legal.severity === "warning" && "Une entreprise en procédure collective est une cible : les fraudeurs se font passer pour l'administrateur judiciaire pour détourner des paiements.",
    f.legal.simulated && "(Annonce simulée en démo.)",
  ], { severity: f.legal.severity }, "BODACC (Bulletin officiel des annonces civiles et commerciales)");

  // --- Activité -------------------------------------------------------------
  add("activite", "activite.profil", "Activité et taille", [
    f.registry && `Métier : ${f.registry.activity}.`,
    f.directory?.nafCode && `Code NAF ${f.directory.nafCode}.`,
    f.directory?.sizeCategory && `Catégorie : ${SIZE[f.directory.sizeCategory] ?? f.directory.sizeCategory}${f.directory.employeesBand ? `, tranche d'effectif ${f.directory.employeesBand}` : ""}.`,
    `Tiers enregistrés : ${plural(f.counterparties.suppliers, "fournisseur")} et ${plural(f.counterparties.customers, "client")}${f.counterparties.trusted ? `, dont ${f.counterparties.trusted} de confiance` : ""}${f.counterparties.suspicious ? `, ${f.counterparties.suspicious} marqués suspects` : ""}.`,
  ], { naf: f.directory?.nafCode ?? null, size: f.directory?.sizeCategory ?? null, ...f.counterparties }, "Sentinelle + annuaire Sirene");
  if (f.topSuppliers.length) add("activite", "activite.fournisseurs", "Fournisseurs habituels", [
    "Fournisseurs les plus payés sur 12 mois :",
    f.topSuppliers.map((s) => `${s.name} (${plural(s.payments, "paiement")}, habituellement ${eur(s.median)}, ${eur(s.total)} au total)`).join(" ; ") + ".",
    "Un paiement très au-dessus du montant habituel d'un fournisseur, ou vers un nouveau compte, doit être vérifié par un contre-appel.",
  ], { top: f.topSuppliers }, "Sentinelle (paiements)");

  // --- Finances -------------------------------------------------------------
  add("finances", "finances.paiements", "Paiements habituels", [
    f.payments.count90 ? `Sur 90 jours : ${plural(f.payments.count90, "paiement")} pour ${eur(f.payments.total90)} ; montant médian ${eur(f.payments.median90)}, le plus élevé ${eur(f.payments.max90)}.` : "Aucun paiement enregistré sur 90 jours.",
    f.payments.foreignIban90 > 0 ? `${plural(f.payments.foreignIban90, "paiement")} vers un IBAN étranger sur la période.` : f.payments.count90 ? "Tous les paiements de la période partent vers des IBAN français : un IBAN étranger est inhabituel." : null,
    f.payments.pending && `${plural(f.payments.pending, "paiement")} en attente de validation.`,
    o.paymentTerms && `Conditions de paiement affichées : ${o.paymentTerms.replace(/\.+$/, "")}.`,
  ], { ...f.payments }, "Sentinelle (paiements)");
  add("finances", "finances.comptes", "Comptes bancaires de l'entreprise", [
    f.ownAccounts.count ? `${plural(f.ownAccounts.count, "compte")} déclaré(s), ${f.ownAccounts.verified} vérifié(s)${f.ownAccounts.countries.length ? `, pays : ${f.ownAccounts.countries.join(", ")}` : ""}.` : "Aucun compte bancaire déclaré.",
    "Seul un changement de RIB certifié (niveau 4) peut être diffusé aux clients ; tout autre « nouveau RIB » au nom de l'entreprise est une usurpation possible.",
  ], { ...f.ownAccounts }, "Sentinelle (comptes)");
  add("finances", "finances.factures", "Factures", [
    `Sur 90 jours : ${plural(f.invoices.received90, "facture")} reçue(s), dont ${f.invoices.einvoice90} électronique(s), et ${plural(f.invoices.issued90, "facture")} émise(s).`,
    f.invoices.overdueIssued > 0 && `${plural(f.invoices.overdueIssued, "facture")} émise(s) en retard de paiement.`,
  ], { ...f.invoices }, "Sentinelle (factures)");

  // --- Équipe ---------------------------------------------------------------
  add("equipe", "equipe.roles", "Équipe et validation des paiements", [
    `${plural(f.team.active, "membre")} actif(s) : ${Object.entries(f.team.roles).map(([r, n]) => `${n} ${ROLES[r] ?? r}${n > 1 ? "s" : ""}`).join(", ")}.`,
    f.team.approvers.length ? `Peuvent valider des paiements : ${f.team.approvers.map((a) => `${a.name} (${ROLES[a.role] ?? a.role}, plafond ${a.role === "owner" ? "sans limite" : eur(a.limit)})`).join(" ; ")}.` : null,
    "Une demande de virement qui contourne ce circuit (secret, urgence, « ne passe pas par la compta ») est un signe de fraude au président.",
  ], { roles: f.team.roles, approvers: f.team.approvers.length }, "Sentinelle (équipe)");
  add("equipe", "equipe.absences", "Absences et déplacements à venir", [
    f.team.absences30.length ? `Dans les 30 prochains jours : ${f.team.absences30.map((a) => `${a.name} ${a.kind === "travel" ? "en déplacement" : "absent(e)"} ${new Date(a.from) <= f.now ? `jusqu'au ${day(a.to)}` : `du ${day(a.from)} au ${day(a.to)}`}`).join(" ; ")}.` : "Aucune absence ni déplacement prévu dans les 30 prochains jours.",
    f.team.absences30.length > 0 && "Les fraudeurs attaquent quand le dirigeant ou le valideur est absent : une demande « de sa part » pendant ces dates doit être confirmée sur son numéro habituel.",
  ], { absences: f.team.absences30.length }, "Agenda de l'équipe");

  // --- Réseau ---------------------------------------------------------------
  add("reseau", "reseau.partenaires", "Partenaires reliés sur Sentinelle", [
    `${plural(f.network.suppliersLinked, "fournisseur")} relié(s) (${f.network.certifiedSuppliers} certifié(s) niveau 3 ou plus) et ${plural(f.network.customersLinked, "client")} relié(s).`,
    f.counterparties.suppliers > f.network.suppliersLinked && `${f.counterparties.suppliers - f.network.suppliersLinked} fournisseur(s) ne sont pas encore sur le réseau : leurs changements de RIB ne peuvent pas être confirmés par la double vérification.`,
  ], { ...f.network }, "Réseau Sentinelle");

  // --- Sécurité -------------------------------------------------------------
  const cats = Object.entries(f.security.byCategory).sort((a, b) => b[1] - a[1]);
  add("securite", "securite.alertes", "Alertes et attaques récentes", [
    f.security.alerts90 ? `Sur 90 jours : ${plural(f.security.alerts90, "alerte")} (${f.security.open} encore ouverte(s), ${f.security.fraud90} fraude(s) confirmée(s)).` : "Aucune alerte sur 90 jours.",
    cats.length && `Par type : ${cats.map(([k, n]) => `${CATEGORIES[k] ?? k} ${n}`).join(", ")}.`,
    f.security.attackTypes.length && `Attaques reconnues : ${f.security.attackTypes.map((a) => `${a.name} (${a.count})`).join(", ")}.`,
    `Seuil d'alerte : ${f.org.alertThreshold}/100 (${f.org.alertThreshold >= 55 ? "vigilance détendue" : f.org.alertThreshold <= 25 ? "vigilance stricte" : "vigilance équilibrée"}).`,
  ], { ...f.security, byCategory: f.security.byCategory }, "Sentinelle (alertes)");
  add("securite", "securite.surveillance", "Surveillance et formation", [
    f.security.lookalikes ? `${plural(f.security.lookalikes, "domaine sosie", "domaines sosies")} actif(s) imitant l'entreprise.` : "Aucun domaine sosie actif détecté.",
    `${plural(f.security.trainedMembers, "membre")} formé(s) sur ${f.team.active} (${plural(f.security.trainings90, "module")} suivi(s) sur 90 jours).`,
    o.securityPolicy && `Politique de sécurité affichée : ${o.securityPolicy.slice(0, 300)}`,
  ], { lookalikes: f.security.lookalikes, trained: f.security.trainedMembers }, "Sentinelle (protection)");

  // --- Conformité (règles légales : textes stables, rédigés à la main) --------
  const size = f.directory?.sizeCategory;
  const sept2027 = new Date("2027-09-01");
  add("conformite", "conformite.facture_electronique", "Facture électronique", [
    "Réception des factures électroniques obligatoire pour toutes les entreprises depuis le 1er septembre 2026.",
    size === "GE" || size === "ETI"
      ? "Émission obligatoire depuis le 1er septembre 2026 pour les grandes entreprises et ETI."
      : `Émission obligatoire pour les PME et TPE au 1er septembre 2027${f.now < sept2027 ? ` (dans ${Math.ceil((sept2027.getTime() - f.now.getTime()) / 86_400_000)} jours)` : ""}.`,
    "Les fraudeurs profitent de la réforme : faux mails de « plateforme agréée » demandant de se reconnecter ou de payer sur un nouveau compte.",
  ], { size: size ?? null }, "Réforme de la facturation électronique (loi de finances)");
  add("conformite", "conformite.delais", "Délais de paiement et pénalités", [
    "Délai de paiement maximal entre entreprises : 60 jours à compter de la date d'émission de la facture, ou 45 jours fin de mois si le contrat le prévoit (Code de commerce, art. L441-10).",
    "Toute facture payée en retard ouvre droit à une indemnité forfaitaire de 40 € pour frais de recouvrement, en plus des pénalités de retard.",
    "Une pression inhabituelle pour payer « avant l'échéance » est un levier classique de fraude.",
  ], {}, "Code de commerce");
  add("conformite", "conformite.donnees", "Données personnelles et conservation", [
    f.retentionDays > 0 ? `Le texte des mails analysés est effacé après ${f.retentionDays} jours, sauf mails liés à une alerte ouverte ou à une fraude confirmée.` : "Le texte des mails analysés est conservé sans limite de durée (à configurer).",
    "Les signalements à la base de menaces ne révèlent jamais qui a signalé ; toute entrée peut être contestée (droits RGPD).",
  ], { retentionDays: f.retentionDays }, "RGPD + règle de conservation Sentinelle");

  return c;
}

/** Mots de recherche tirés d'une situation (jamais le texte du mail : donnée non fiable). */
const SIGNAL_WORDS: [RegExp, string[]][] = [
  [/^(message\.bank_change_request|iban\.|network\.uncertified_iban)/, ["compte", "RIB"]],
  [/^(identity\.member_impersonation|calendar\.|message\.authority_claim)/, ["absence", "valider"]],
  [/^amount\./, ["habituel", "montant"]],
  [/^domain\.lookalike/, ["sosie"]],
  [/^counterparty\.(insolvency|struck_off|recent_change)/, ["procédure", "annonces"]],
  [/^message\.(credential_request|agent_injection)/, ["hameçonnage", "formation"]],
  [/^message\.factoring_notice/, ["facture", "paiement"]],
];

export function situationQuery(s: { kind: string; counterpartyName?: string | null; claimedMemberName?: string | null; amount?: number | null; foreignIban?: boolean; riskCodes?: string[] }) {
  const words: string[] = [];
  if (s.counterpartyName) words.push(s.counterpartyName);
  if (s.claimedMemberName) words.push(s.claimedMemberName, "absence", "valider");
  if (s.kind === "payment" || s.kind === "invoice") words.push("paiement", "montant", "fournisseur");
  if (s.kind === "bank_account_change") words.push("compte", "RIB");
  if (s.kind === "email") words.push("domaine", "messagerie");
  if (s.foreignIban) words.push("étranger");
  if (s.amount) words.push("habituel");
  for (const code of s.riskCodes ?? []) for (const [re, w] of SIGNAL_WORDS) if (re.test(code)) words.push(...w);
  return [...new Set(words)].join(" ");
}
