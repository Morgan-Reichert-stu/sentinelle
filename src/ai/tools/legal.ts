import "server-only";
import { legalStatus } from "@/core/lookups/legal-notices";
import type { Tool } from "./types";

/**
 * ANNONCES LÉGALES DU TIERS (BODACC) : procédure collective, radiation, modification récente.
 * Contexte typique des faux changements de RIB (« suite à la reprise, nos coordonnées changent »).
 */
export const checkLegalNotices: Tool = {
  name: "check_legal_notices",
  label: "Annonces légales du tiers (BODACC)",
  appliesTo: (s) => !!s.counterparty?.siren && (s.kind === "payment" || s.kind === "invoice" || s.kind === "bank_account_change" || s.identifiers.ibans.length > 0),
  async run({ situation }) {
    const cp = situation.counterparty!;
    const st = await legalStatus(cp.siren);
    if (!st) return [];
    const sim = st.simulated ? " (annonce simulée, démo)" : "";
    if (st.severity === "danger") return [{ code: "counterparty.struck_off", outcome: "risk", label: `${cp.name} : ${st.summary}${sim}` }];
    if (st.severity === "warning") return [{ code: "counterparty.insolvency", outcome: "risk", label: `${cp.name} : ${st.summary}${sim}` }];
    if (st.severity === "info") return [{ code: "counterparty.recent_change", outcome: "risk", label: `${cp.name} : ${st.summary}${sim}` }];
    return [{ code: "counterparty.legal_clean", outcome: "pass", label: `Aucune procédure collective ni radiation pour ${cp.name} (BODACC)` }];
  },
};
