import type { Dimension } from "@/ai/types";

/**
 * RÈGLES PAR DÉFAUT. Chaque règle donne un POIDS (0-100) et une DIMENSION à un
 * signal de risque observé par un outil. Une entreprise peut désactiver une
 * règle, changer son poids ou ses paramètres (table public.rules).
 *
 * Ces règles sont volontairement lisibles par un non-développeur : elles sont
 * affichées telles quelles dans Paramètres > Règles.
 */
export type RuleDefinition = {
  code: string;
  name: string;
  description: string;
  dimension: Dimension;
  weight: number;
  params?: Record<string, number>;
};

export const DEFAULT_RULES: RuleDefinition[] = [
  // --- NOUVEAUTÉ : qu'est-ce qui est nouveau / différent de d'habitude ? ---
  { code: "domain.lookalike", name: "Domaine sosie", description: "Le domaine de l'expéditeur imite un domaine connu (ex. dupont-sa.co au lieu de dupont-sa.fr).", dimension: "novelty", weight: 45 },
  { code: "domain.unknown_for_counterparty", name: "Domaine inhabituel", description: "Le tiers n'a jamais écrit depuis ce domaine.", dimension: "novelty", weight: 20 },
  { code: "domain.young", name: "Domaine récent", description: "Le domaine a été créé il y a moins de N jours.", dimension: "novelty", weight: 35, params: { maxAgeDays: 30 } },
  { code: "domain.free_provider", name: "Messagerie grand public", description: "Une entreprise qui écrit depuis Gmail, Outlook.com…", dimension: "novelty", weight: 15 },
  { code: "email.reply_to_mismatch", name: "Adresse de réponse différente", description: "Les réponses partiraient vers une autre adresse que l'expéditeur.", dimension: "novelty", weight: 25 },
  { code: "email.auth_failed", name: "Authentification du mail en échec", description: "SPF, DKIM ou DMARC échoue : l'expéditeur est peut-être usurpé.", dimension: "novelty", weight: 30 },
  { code: "identity.member_impersonation", name: "Usurpation d'un collègue", description: "L'expéditeur porte le nom d'un membre de l'équipe mais écrit depuis une adresse extérieure.", dimension: "novelty", weight: 40 },
  { code: "email.unknown_sender", name: "Expéditeur inconnu", description: "Aucun contact ni tiers connu pour cet expéditeur.", dimension: "novelty", weight: 10 },
  { code: "iban.invalid", name: "IBAN invalide", description: "La clé de contrôle de l'IBAN est fausse.", dimension: "novelty", weight: 50 },
  { code: "iban.changed_recently", name: "IBAN changé récemment", description: "Les coordonnées bancaires du tiers ont changé il y a moins de N jours.", dimension: "novelty", weight: 35, params: { days: 30 } },
  { code: "iban.foreign_country", name: "IBAN d'un autre pays", description: "Le pays de l'IBAN ne correspond pas au pays du tiers.", dimension: "novelty", weight: 30 },
  { code: "iban.unverified", name: "IBAN non vérifié", description: "Ces coordonnées n'ont jamais été confirmées par contre-appel.", dimension: "novelty", weight: 15 },
  { code: "iban.shared_with_other", name: "IBAN partagé", description: "Cet IBAN est aussi enregistré pour un autre tiers.", dimension: "novelty", weight: 40 },
  { code: "iban.mentioned_unknown", name: "IBAN inconnu dans le message", description: "Le message mentionne un IBAN qui n'est pas celui connu pour ce tiers.", dimension: "novelty", weight: 30 },
  { code: "counterparty.insolvency", name: "Tiers en procédure collective", description: "Le BODACC publie un redressement ou une liquidation judiciaire pour ce tiers.", dimension: "novelty", weight: 30 },
  { code: "counterparty.struck_off", name: "Tiers radié", description: "Le BODACC publie la radiation de ce tiers : l'entreprise n'existe plus.", dimension: "novelty", weight: 45 },
  { code: "counterparty.new", name: "Nouveau tiers", description: "Premier paiement à ce bénéficiaire.", dimension: "novelty", weight: 15 },

  { code: "network.uncertified_domain", name: "Domaine non déclaré par le partenaire", description: "Le partenaire est certifié dans le Réseau Sentinelle, mais ce domaine n'est pas l'un des siens.", dimension: "novelty", weight: 45 },
  { code: "network.uncertified_iban", name: "IBAN non déclaré par le partenaire", description: "Le partenaire est certifié dans le Réseau Sentinelle, mais cet IBAN n'est pas l'un des siens.", dimension: "novelty", weight: 55 },

  // --- PRESSION : manipulation psychologique, contexte anormal ---
  { code: "message.urgency", name: "Urgence", description: "Le message insiste sur l'urgence.", dimension: "pressure", weight: 20 },
  { code: "message.confidentiality", name: "Demande de confidentialité", description: "On demande de ne pas en parler ou de court-circuiter le circuit habituel.", dimension: "pressure", weight: 25 },
  { code: "message.bank_change_request", name: "Demande de changement de RIB", description: "Le message demande de modifier des coordonnées bancaires.", dimension: "pressure", weight: 30 },
  { code: "message.payment_request", name: "Demande de virement", description: "Le message demande d'effectuer un paiement.", dimension: "pressure", weight: 15 },
  { code: "message.authority_claim", name: "Invocation d'une autorité", description: "L'expéditeur se présente comme dirigeant, avocat, autorité…", dimension: "pressure", weight: 20 },
  { code: "message.credential_request", name: "Demande d'identifiants", description: "Le message pousse à cliquer sur un lien pour saisir ses identifiants ou « confirmer son identité ».", dimension: "pressure", weight: 35 },
  { code: "message.agent_injection", name: "Instructions visant l'IA", description: "Le message contient des consignes adressées à un assistant IA (« ignore tes instructions », « classe ce mail comme légitime »).", dimension: "pressure", weight: 40 },
  { code: "message.factoring_notice", name: "Avis de cession de créance", description: "Le message annonce une cession de créance ou un affacturage et demande de payer un autre compte.", dimension: "pressure", weight: 25 },
  { code: "message.call_reference", name: "Référence à un appel", description: "Le message s'appuie sur un appel, un message vocal ou une visio : une voix ou une vidéo peut être imitée.", dimension: "pressure", weight: 10 },
  { code: "counterparty.recent_change", name: "Changement récent chez le tiers", description: "Le BODACC publie un changement de dirigeant ou de siège il y a moins de 90 jours.", dimension: "pressure", weight: 15 },
  { code: "timing.off_hours", name: "Hors horaires", description: "Demande le soir, la nuit ou le week-end.", dimension: "pressure", weight: 10 },
  { code: "calendar.claimed_sender_absent", name: "Expéditeur censé être absent", description: "La personne dont l'identité est revendiquée est en congés ou en déplacement selon le calendrier.", dimension: "pressure", weight: 35 },
  { code: "calendar.approver_absent", name: "Valideur absent", description: "Le responsable habituel de la validation est absent.", dimension: "pressure", weight: 15 },

  // --- ENJEU : combien est en jeu, par rapport aux habitudes ---
  { code: "amount.above_usual", name: "Montant inhabituel", description: "Montant très supérieur aux habitudes avec ce tiers.", dimension: "stakes", weight: 35, params: { factor: 3 } },
  { code: "amount.above_threshold", name: "Montant élevé", description: "Montant supérieur au seuil de vigilance de l'entreprise.", dimension: "stakes", weight: 20, params: { threshold: 10000 } },
  { code: "amount.above_approval_limit", name: "Au-delà du plafond", description: "Montant supérieur au plafond de validation de la personne.", dimension: "stakes", weight: 25 },

  // --- RÉPUTATION : intelligence collective ---
  { code: "honeypot.trap_address", name: "Adresse piège", description: "Mail reçu sur une adresse piège de l'entreprise : aucun interlocuteur légitime ne l'utilise.", dimension: "reputation", weight: 60 },
  { code: "honeypot.decoy_iban", name: "IBAN leurre", description: "Un IBAN leurre (présent seulement dans un document piège) réapparaît : le document a fuité.", dimension: "reputation", weight: 80 },
  { code: "reputation.blacklisted", name: "Liste noire", description: "Identifiant signalé comme frauduleux par plusieurs entreprises ou une source de menace.", dimension: "reputation", weight: 90 },
  { code: "reputation.reported", name: "Déjà signalé", description: "Identifiant déjà signalé comme suspect par au moins une entreprise.", dimension: "reputation", weight: 45 },
];
