import "server-only";
import type { Signal } from "@/ai/types";
import type { Tool } from "./types";
import { domainOf } from "./lib/strings";
import { numericDate } from "@/lib/format";

/**
 * COHÉRENCE AVEC L'AGENDA : la personne dont on revendique l'identité est-elle
 * en congés ou en déplacement ? La demande arrive-t-elle hors horaires ?
 */
export const checkCalendar: Tool = {
  name: "check_calendar",
  label: "Cohérence avec l'agenda",
  appliesTo: (s) => s.kind === "email" || s.kind === "payment",
  async run({ ai, situation }) {
    const signals: Signal[] = [];
    const at = situation.occurredAt;
    const person = situation.claimedMember;

    if (person) {
      const events = await ai.calendarAt(person.id, new Date());
      const away = events.find((e) => e.kind === "absence" || e.kind === "travel");
      if (away) {
        signals.push({
          code: "calendar.claimed_sender_absent",
          outcome: "risk",
          label: `${person.full_name} est ${away.kind === "travel" ? "en déplacement" : "absente/absent"} (${away.title}) jusqu'au ${numericDate(away.ends_at)}`,
        });
      } else {
        signals.push({ code: "calendar.present", outcome: "pass", label: `${person.full_name} est présent(e) selon l'agenda` });
      }
    }

    const day = at.getDay();
    const hour = at.getHours();
    if (day === 0 || day === 6 || hour < 7 || hour >= 19) {
      signals.push({
        code: "timing.off_hours",
        outcome: "risk",
        label: `Reçu ${day === 0 || day === 6 ? "le week-end" : "hors horaires"} (${at.toLocaleString("fr-FR", { weekday: "long", hour: "2-digit", minute: "2-digit" })})`,
      });
    }
    return signals;
  },
};

/**
 * RÉPUTATION PARTAGÉE : ces identifiants ont-ils été signalés par d'autres
 * entreprises ? (empreintes hachées, aucune donnée nominative partagée)
 */
export const checkReputation: Tool = {
  name: "check_reputation",
  label: "Réputation partagée",
  appliesTo: () => true,
  async run({ ai, situation }) {
    const ids: { kind: "email" | "domain" | "iban"; value: string; label: string }[] = [];
    if (situation.email) {
      ids.push({ kind: "email", value: situation.email.from_address, label: "Adresse de l'expéditeur" });
      ids.push({ kind: "domain", value: domainOf(situation.email.from_address), label: "Domaine de l'expéditeur" });
    }
    for (const iban of new Set(situation.identifiers.ibans)) ids.push({ kind: "iban", value: iban, label: "IBAN" });
    if (situation.payment) ids.push({ kind: "iban", value: situation.payment.iban, label: "IBAN du virement" });

    const signals: Signal[] = [];
    for (const id of ids) {
      const rep = await ai.reputation(id.kind, id.value);
      if (rep?.status === "blacklisted") {
        signals.push({ code: "reputation.blacklisted", outcome: "risk", label: `${id.label} sur liste noire (signalé par ${rep.fraud_reports} entreprises)` });
      } else if (rep && rep.fraud_reports > 0) {
        signals.push({ code: "reputation.reported", outcome: "risk", label: `${id.label} déjà signalé comme frauduleux par une entreprise` });
      }
    }
    if (!signals.length) signals.push({ code: "reputation.clean", outcome: "pass", label: "Aucun signalement dans la base partagée" });
    return signals;
  },
};
