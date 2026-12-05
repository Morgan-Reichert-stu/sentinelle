import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { audit } from "@/core/audit/log";

/**
 * Effets d'une réponse du partenaire, CHEZ LE DEMANDEUR :
 *  - « Ce n'est pas nous » : alerte -> fraude confirmée, identifiants signalés à la
 *    communauté, le partenaire est prévenu qu'on usurpe son identité ;
 *  - « C'est bien nous » : alerte -> légitime, et Sentinelle APPREND (domaine
 *    ajouté au tiers, IBAN marqué « confirmé par le partenaire »).
 */
export async function applyVerificationOutcome(requestId: string) {
  const db = createAdminClient();
  const { data: req } = await db.from("verification_requests").select("*").eq("id", requestId).single();
  if (!req || req.status === "pending") return;
  const [{ data: target }, { data: requester }] = await Promise.all([
    db.from("organizations").select("name").eq("id", req.target_org_id).single(),
    db.from("organizations").select("name").eq("id", req.requester_org_id).single(),
  ]);
  const ctx = (req.context ?? {}) as Record<string, string | null>;
  const now = new Date().toISOString();
  const partner = target?.name ?? "Le partenaire";

  if (req.alert_id) {
    await db
      .from("alerts")
      .update({
        status: req.status === "denied" ? "fraud" : "legit",
        resolved_at: now,
        resolution_note: req.status === "denied" ? `${partner} a confirmé ne pas être à l'origine de cette demande.` : `${partner} a confirmé être à l'origine de cette demande.`,
      })
      .eq("id", req.alert_id)
      .eq("organization_id", req.requester_org_id);
  }

  // Les identifiants concernés
  let fromAddress: string | null = null;
  let iban: string | null = null;
  if (req.subject_type === "email" && req.subject_id) {
    const { data: e } = await db.from("emails").select("from_address").eq("id", req.subject_id).eq("organization_id", req.requester_org_id).maybeSingle();
    fromAddress = e?.from_address ?? null;
  }
  if (req.subject_type === "payment" && req.subject_id) {
    const { data: p } = await db.from("payments").select("iban, bank_account_id").eq("id", req.subject_id).eq("organization_id", req.requester_org_id).maybeSingle();
    iban = p?.iban ?? null;
    if (p?.bank_account_id && req.status === "confirmed") {
      await db.from("bank_accounts").update({ verification: "partner_confirmed", verified_at: now }).eq("id", p.bank_account_id);
    }
  }
  if (req.subject_type === "bank_account" && req.subject_id) {
    const { data: b } = await db.from("bank_accounts").select("iban").eq("id", req.subject_id).eq("organization_id", req.requester_org_id).maybeSingle();
    iban = b?.iban ?? null;
    if (req.status === "confirmed") {
      await db.from("bank_accounts").update({ verification: "partner_confirmed", verified_at: now }).eq("id", req.subject_id);
    }
  }
  iban ??= ctx.iban ?? null;

  if (req.status === "denied") {
    const ids: [string, string][] = [];
    if (fromAddress) ids.push(["email", fromAddress], ["domain", fromAddress.split("@")[1]]);
    if (iban) ids.push(["iban", iban]);
    for (const [kind, raw] of ids) await db.rpc("report_identifier_system", { org: req.requester_org_id, kind, raw, verdict: "fraud" });

    await db.from("org_notifications").insert([
      {
        organization_id: req.target_org_id,
        kind: "impersonation",
        title: `Usurpation : quelqu'un se fait passer pour vous auprès de ${requester?.name ?? "un client"}`,
        body: fromAddress
          ? `Un mail envoyé depuis « ${fromAddress} » a été démenti par votre équipe. Prévenez vos autres clients si besoin.`
          : "Une demande de paiement à votre nom a été démentie par votre équipe.",
        link: "/reseau",
      },
      {
        organization_id: req.requester_org_id,
        kind: "verification",
        title: `${partner} confirme : ce n'est pas eux`,
        body: "La fraude est confirmée et les identifiants ont été signalés à la communauté. Ne donnez pas suite.",
        link: req.alert_id ? `/alerts/${req.alert_id}` : "/reseau",
      },
    ]);
  } else {
    if (fromAddress && req.counterparty_id) {
      const domain = fromAddress.split("@")[1];
      const { data: cp } = await db.from("counterparties").select("email_domains").eq("id", req.counterparty_id).single();
      if (cp && !cp.email_domains.includes(domain)) {
        await db.from("counterparties").update({ email_domains: [...cp.email_domains, domain] }).eq("id", req.counterparty_id);
      }
    }
    await db.from("org_notifications").insert({
      organization_id: req.requester_org_id,
      kind: "verification",
      title: `${partner} confirme : la demande est authentique`,
      body: "Sentinelle a mis à jour la fiche du tiers : la prochaine fois, aucune alerte.",
      link: req.alert_id ? `/alerts/${req.alert_id}` : "/reseau",
    });
  }

  await audit({
    organizationId: req.requester_org_id,
    actorKind: "system",
    action: `network.verification_outcome_${req.status}`,
    entityType: "verification_request",
    entityId: req.id,
  });
}
