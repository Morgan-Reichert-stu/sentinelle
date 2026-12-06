import "server-only";
import type { Signal } from "@/ai/types";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Tool } from "./types";

/**
 * PIÈGES (honeypots passifs) : la situation touche-t-elle un piège de l'entreprise ?
 *  - un mail envoyé à une ADRESSE PIÈGE : personne de légitime ne l'utilise → mail hostile ;
 *  - un IBAN LEURRE cité (mail, facture, paiement, nouveau compte) : il n'existe que dans un
 *    document leurre → ce document a fuité et sert à préparer une fraude.
 * L'outil observe seulement (les déclenchements sont enregistrés par l'orchestrateur).
 */
const clean = (v: string) => v.replace(/\s/g, "").toUpperCase();

export const checkHoneypots: Tool = {
  name: "check_honeypots",
  label: "Pièges de l'entreprise",
  appliesTo: (s) => s.kind === "email" || s.kind === "invoice" || s.kind === "payment" || s.kind === "bank_account_change",
  async run({ ai, situation }) {
    const { data: traps } = await createAdminClient().from("honeypots").select("id, kind, value, label").eq("organization_id", ai.organizationId).eq("is_active", true).in("kind", ["email", "iban"]);
    if (!traps?.length) return [];
    const signals: Signal[] = [];
    const to = (situation.email?.to_addresses ?? []).map((a) => a.toLowerCase());
    for (const t of traps.filter((t) => t.kind === "email" && to.includes(t.value.toLowerCase()))) {
      signals.push({ code: "honeypot.trap_address", outcome: "risk", label: `Envoyé à une adresse piège (${t.label}) : aucun interlocuteur légitime n'écrit à cette adresse`, detail: { honeypotId: t.id } });
    }
    const ibans = new Set([...situation.identifiers.ibans, situation.payment?.iban, situation.bankAccount?.iban].filter((i): i is string => !!i).map(clean));
    for (const t of traps.filter((t) => t.kind === "iban" && ibans.has(clean(t.value)))) {
      signals.push({ code: "honeypot.decoy_iban", outcome: "risk", label: `IBAN leurre réutilisé (${t.label}) : ce document a fuité et sert à préparer une fraude`, detail: { honeypotId: t.id } });
    }
    return signals;
  },
};
