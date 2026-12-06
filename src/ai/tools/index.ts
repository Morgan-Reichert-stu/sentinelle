import { analyzeMessage } from "./message";
import { checkDomain, checkSender } from "./sender";
import { checkIban, compareProfile } from "./finance";
import { checkCalendar, checkReputation } from "./context-checks";
import { checkNetwork } from "./network";
import { checkLegalNotices } from "./legal";
import { checkHoneypots } from "./honeypot";
import type { Tool } from "./types";

/**
 * Ordre d'exécution : chaque outil peut enrichir la Situation pour les suivants
 * (ex. check_sender identifie le tiers, analyze_message extrait montant et IBAN).
 */
export const TOOLS: Tool[] = [checkSender, checkDomain, analyzeMessage, checkCalendar, checkIban, checkLegalNotices, checkNetwork, compareProfile, checkReputation, checkHoneypots];

export type { Tool } from "./types";
