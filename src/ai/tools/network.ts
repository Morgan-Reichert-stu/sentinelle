import "server-only";
import { normalizeIban } from "@/lib/iban";
import type { Signal } from "@/ai/types";
import type { Tool } from "./types";
import { domainOf } from "./lib/strings";

/**
 * RÉSEAU SENTINELLE : le partenaire a-t-il lui-même certifié ce domaine / cet IBAN ?
 * C'est le signal le plus fiable de tous : il vient du partenaire, pas d'une déduction.
 */
export const checkNetwork: Tool = {
  name: "check_network",
  label: "Vérification auprès du Réseau Sentinelle",
  appliesTo: (s) => !!s.counterparty,
  async run({ ai, situation }) {
    const cp = situation.counterparty!;
    const partner = await ai.networkPartner(cp.id);
    if (!partner) {
      return [{ code: "network.not_member", outcome: "info", label: `${cp.name} n'est pas encore membre du Réseau Sentinelle` }];
    }
    const signals: Signal[] = [{ code: "network.member", outcome: "pass", label: `${partner.name} est membre certifié du réseau (niveau ${partner.level})` }];

    if (situation.email) {
      const domain = domainOf(situation.email.from_address);
      if (partner.domains.length) {
        signals.push(
          (await ai.partnerCertifies(partner.id, "domain", domain))
            ? { code: "network.certified_domain", outcome: "pass", label: `Domaine « ${domain} » certifié par ${partner.name}` }
            : { code: "network.uncertified_domain", outcome: "risk", label: `${partner.name} n'a jamais déclaré le domaine « ${domain} »` },
        );
      }
    }
    const ibans = [...new Set([...situation.identifiers.ibans, ...(situation.payment ? [situation.payment.iban] : [])].map(normalizeIban))];
    if (partner.ibans.length) {
      for (const iban of ibans) {
        signals.push(
          (await ai.partnerCertifies(partner.id, "iban", iban))
            ? { code: "network.certified_iban", outcome: "pass", label: `IBAN certifié par ${partner.name} (preuve bancaire)` }
            : { code: "network.uncertified_iban", outcome: "risk", label: `Cet IBAN n'est PAS celui déclaré par ${partner.name}` },
        );
      }
    }
    return signals;
  },
};
