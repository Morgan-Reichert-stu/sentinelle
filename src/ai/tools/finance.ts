import "server-only";
import { ibanCountry, isValidIban, normalizeIban } from "@/lib/iban";
import { eur } from "@/lib/format";
import type { Signal } from "@/ai/types";
import type { Tool } from "./types";

/**
 * CONTRÔLE DES IBAN : clé de contrôle, pays, IBAN inconnu pour ce tiers,
 * IBAN partagé avec un autre tiers, changement récent, vérification.
 */
export const checkIban: Tool = {
  name: "check_iban",
  label: "Contrôle des coordonnées bancaires",
  appliesTo: (s) => s.identifiers.ibans.length > 0 || !!s.bankAccount || !!s.payment,
  async run({ ai, rules, situation }) {
    const signals: Signal[] = [];
    const cp = situation.counterparty;
    const known = cp ? await ai.bankAccountsOf(cp.id) : [];
    const knownIbans = new Set(known.map((b) => b.iban));

    const ibans = [...new Set([...situation.identifiers.ibans, ...(situation.payment ? [situation.payment.iban] : [])].map(normalizeIban))];
    for (const iban of ibans) {
      if (!isValidIban(iban)) {
        signals.push({ code: "iban.invalid", outcome: "risk", label: `IBAN ${iban.slice(0, 4)}… invalide (clé de contrôle fausse)` });
        continue;
      }
      const country = ibanCountry(iban);
      if (cp && country !== cp.country) {
        signals.push({ code: "iban.foreign_country", outcome: "risk", label: `IBAN ${country} pour un tiers basé en ${cp.country}` });
      }
      if ((situation.kind === "email" || situation.kind === "invoice") && cp && !knownIbans.has(iban)) {
        signals.push({
          code: "iban.mentioned_unknown",
          outcome: "risk",
          label: situation.kind === "invoice" ? `L'IBAN de la facture n'est pas celui connu pour ${cp.name}` : `L'IBAN cité n'est pas celui connu pour ${cp.name}`,
        });
      }
      const users = await ai.counterpartiesUsingIban(iban);
      if (cp && users.some((id) => id !== cp.id)) {
        signals.push({ code: "iban.shared_with_other", outcome: "risk", label: "Cet IBAN est aussi enregistré pour un autre tiers" });
      }
    }

    // Paiement / ajout d'IBAN : fraîcheur et vérification du compte utilisé
    const account = situation.bankAccount ?? (situation.payment?.bank_account_id ? known.find((b) => b.id === situation.payment!.bank_account_id) : undefined);
    if (account) {
      const days = (Date.now() - new Date(account.created_at).getTime()) / 86_400_000;
      if (days < rules.param("iban.changed_recently", "days", 30) && known.length > 1) {
        const h = Math.round(days * 24);
        signals.push({ code: "iban.changed_recently", outcome: "risk", label: `IBAN ajouté ${h < 1 ? "à l'instant" : h < 48 ? `il y a ${h} heure${h > 1 ? "s" : ""}` : `il y a ${Math.round(days)} jours`}` });
      }
      if (account.verification === "unverified") {
        signals.push({ code: "iban.unverified", outcome: "risk", label: "Coordonnées jamais confirmées par contre-appel" });
      } else if (account.verification === "callback_ok") {
        signals.push({ code: "iban.verified", outcome: "pass", label: "IBAN vérifié par contre-appel" });
      }
    }
    if (!signals.length && ibans.length) signals.push({ code: "iban.ok", outcome: "pass", label: "IBAN connu et cohérent" });
    return signals;
  },
};

/**
 * COMPARAISON AUX HABITUDES : montant par rapport à l'historique avec ce tiers,
 * seuil de vigilance de l'entreprise, plafond de validation de la personne.
 */
export const compareProfile: Tool = {
  name: "compare_profile",
  label: "Comparaison avec les habitudes",
  appliesTo: (s) => !!s.amount,
  async run({ ai, rules, situation }) {
    const amount = situation.amount!;
    const signals: Signal[] = [];
    const cp = situation.counterparty;

    if (cp) {
      const history = await ai.paymentHistory(cp.id, situation.payment?.id);
      if (history.length >= 2) {
        const avg = history.reduce((s, h) => s + h.amount, 0) / history.length;
        const max = Math.max(...history.map((h) => h.amount));
        const factor = rules.param("amount.above_usual", "factor", 3);
        if (amount > Math.max(max * 1.5, avg * factor)) {
          signals.push({
            code: "amount.above_usual",
            outcome: "risk",
            label: `${eur(amount)}, soit ${Math.round(amount / avg)}× le paiement habituel à ${cp.name} (≈ ${eur(Math.round(avg))})`,
          });
        } else {
          signals.push({ code: "amount.usual", outcome: "pass", label: `Montant cohérent avec l'historique (${history.length} paiements)` });
        }
      } else {
        signals.push({ code: "counterparty.new", outcome: "risk", label: `Premier paiement de ce type à ${cp.name}` });
      }
    } else {
      signals.push({ code: "amount.no_history", outcome: "info", label: "Aucun paiement de ce type dans l'historique" });
    }

    const threshold = rules.param("amount.above_threshold", "threshold", 10000);
    if (amount >= threshold) {
      signals.push({ code: "amount.above_threshold", outcome: "risk", label: `Montant supérieur au seuil de vigilance (${eur(threshold)})` });
    }
    const requester = situation.actorMember;
    if (requester && amount > Number(requester.approval_limit)) {
      signals.push({
        code: "amount.above_approval_limit",
        outcome: "risk",
        label: `Au-delà du plafond de validation de ${requester.full_name} (${eur(requester.approval_limit)})`,
      });
    }
    return signals;
  },
};
