import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { channelHash } from "@/core/network/identity";
import { partnerForCounterparty } from "@/core/network/registry";
import { ibanCountry, isValidIban, normalizeIban } from "@/lib/iban";

/**
 * VÉRIFICATION INSTANTANÉE (API /v1/checks) : un ERP ou un CRM demande, AVANT
 * d'agir, « cet IBAN / ce mail est-il fiable pour ce tiers ? ». Lecture seule,
 * déterministe, sans LLM : réponse en quelques millisecondes.
 */
export type CheckInput = { iban?: string; email?: string; counterparty?: { siren?: string; name?: string } };
type Signal = { code: string; severity: "ok" | "info" | "warning" | "danger"; label: string };

export async function runCheck(organizationId: string, input: CheckInput) {
  const db = createAdminClient();
  const signals: Signal[] = [];

  // Tiers concerné (lecture seule : on ne crée rien ici)
  let cp: { id: string; name: string; country: string; email_domains: string[] } | null = null;
  if (input.counterparty?.siren || input.counterparty?.name) {
    let q = db.from("counterparties").select("id, name, country, email_domains").eq("organization_id", organizationId);
    q = input.counterparty.siren ? q.eq("siren", input.counterparty.siren) : q.ilike("name", input.counterparty.name!);
    cp = (await q.limit(1).maybeSingle()).data;
    signals.push(cp ? { code: "counterparty.known", severity: "ok", label: `Tiers connu : ${cp.name}` } : { code: "counterparty.unknown", severity: "warning", label: "Tiers inconnu de Sentinelle" });
  }
  const partnerId = cp ? await partnerForCounterparty(organizationId, cp.id) : null;

  if (input.iban) {
    const iban = normalizeIban(input.iban);
    if (!isValidIban(iban)) signals.push({ code: "iban.invalid", severity: "danger", label: "IBAN invalide (clé de contrôle)" });
    else {
      if (cp && ibanCountry(iban) !== cp.country) signals.push({ code: "iban.foreign_country", severity: "warning", label: `IBAN ${ibanCountry(iban)} pour un tiers basé en ${cp.country}` });
      if (cp) {
        const { data: acc } = await db.from("bank_accounts").select("verification, created_at, is_active").eq("counterparty_id", cp.id).eq("iban", iban).maybeSingle();
        if (!acc) signals.push({ code: "iban.unknown_for_counterparty", severity: "danger", label: "Cet IBAN n'a jamais été utilisé avec ce tiers" });
        else if (acc.verification === "unverified") signals.push({ code: "iban.unverified", severity: "warning", label: "IBAN connu mais jamais vérifié" });
        else signals.push({ code: "iban.verified", severity: "ok", label: "IBAN connu et vérifié" });
      }
      if (partnerId) {
        const { data } = await db.from("org_channels").select("id").eq("organization_id", partnerId).eq("kind", "iban").eq("value_hash", channelHash("iban", iban)).eq("status", "verified").maybeSingle();
        signals.push(data ? { code: "network.certified_iban", severity: "ok", label: "IBAN certifié par le partenaire (Réseau Sentinelle)" } : { code: "network.uncertified_iban", severity: "danger", label: "IBAN NON déclaré par le partenaire (Réseau Sentinelle)" });
      }
      const { data: rep } = await db.rpc("lookup_identifier", { kind: "iban", raw: iban });
      if (rep?.[0]?.fraud_reports) signals.push({ code: "reputation.reported", severity: "danger", label: `IBAN signalé comme frauduleux (${rep[0].fraud_reports} signalement(s))` });
    }
  }

  if (input.email) {
    const email = input.email.toLowerCase();
    const domain = email.split("@")[1] ?? "";
    if (cp) {
      signals.push(cp.email_domains.includes(domain) ? { code: "domain.known", severity: "ok", label: `Domaine habituel de ${cp.name}` } : { code: "domain.unknown_for_counterparty", severity: "warning", label: `Domaine « ${domain} » inhabituel pour ${cp.name}` });
    }
    if (partnerId) {
      const { data } = await db.from("org_channels").select("id").eq("organization_id", partnerId).eq("kind", "domain").eq("value_hash", channelHash("domain", domain)).eq("status", "verified").maybeSingle();
      signals.push(data ? { code: "network.certified_domain", severity: "ok", label: "Domaine certifié par le partenaire" } : { code: "network.uncertified_domain", severity: "danger", label: "Domaine NON déclaré par le partenaire" });
    }
    for (const [kind, v] of [["email", email], ["domain", domain]] as const) {
      const { data: rep } = await db.rpc("lookup_identifier", { kind, raw: v });
      if (rep?.[0]?.fraud_reports) signals.push({ code: "reputation.reported", severity: "danger", label: `${kind === "email" ? "Adresse" : "Domaine"} signalé(e) comme frauduleux` });
    }
  }

  const verdict = signals.some((s) => s.severity === "danger") ? "danger" : signals.some((s) => s.severity === "warning") ? "caution" : "ok";
  const advice =
    verdict === "danger"
      ? "Ne pas payer ni modifier de coordonnées avant vérification auprès du tiers, par un canal déjà connu."
      : verdict === "caution"
        ? "Vérification recommandée avant tout paiement."
        : "Aucune anomalie détectée.";
  return { verdict, advice, counterparty: cp ? { id: cp.id, name: cp.name, network_member: !!partnerId } : null, signals };
}
