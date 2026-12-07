import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { audit } from "@/core/audit/log";
import { broadcastFraudForCounterparty } from "@/core/network/collective-alert";

/**
 * Effets d'une réponse du partenaire, CHEZ LE DEMANDEUR :
 *  - « Ce n'est pas nous » : alerte -> fraude confirmée, identifiants signalés à la
 *    communauté, le partenaire est prévenu qu'on usurpe son identité ;
 *  - « C'est bien nous » : alerte -> légitime, et Sentinelle APPREND (domaine
 *    ajouté au tiers, IBAN marqué « confirmé par le partenaire »).
 * Fonctionne aussi pour une réponse SANS COMPTE (contact invité, `guest_contact_id`) :
 * dans ce cas, pas d'alerte d'usurpation côté partenaire (il n'a pas d'espace).
 */
export async function applyVerificationOutcome(requestId: string) {
  const db = createAdminClient();
  const { data: req } = await db.from("verification_requests").select("*").eq("id", requestId).single();
  if (!req || req.status === "pending") return;
  // Réponse d'un membre du réseau (target_org_id) ou d'un contact invité, sans compte (guest_contact_id).
  const isGuest = !req.target_org_id;
  const [{ data: target }, { data: requester }, { data: guest }, { data: cp }] = await Promise.all([
    req.target_org_id ? db.from("organizations").select("name").eq("id", req.target_org_id).single() : Promise.resolve({ data: null }),
    db.from("organizations").select("name").eq("id", req.requester_org_id).single(),
    req.guest_contact_id ? db.from("contacts").select("full_name").eq("id", req.guest_contact_id).eq("organization_id", req.requester_org_id).maybeSingle() : Promise.resolve({ data: null }),
    isGuest && req.counterparty_id ? db.from("counterparties").select("name").eq("id", req.counterparty_id).eq("organization_id", req.requester_org_id).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  const ctx = (req.context ?? {}) as Record<string, string | null>;
  const now = new Date().toISOString();
  const partner = isGuest
    ? [guest?.full_name, cp?.name && `(${cp.name})`].filter(Boolean).join(" ") || "Votre contact de confiance"
    : (target?.name ?? "Le partenaire");
  const via = isGuest ? " (lien de confirmation à usage unique)" : "";

  if (req.alert_id) {
    await db
      .from("alerts")
      .update({
        status: req.status === "denied" ? "fraud" : "legit",
        resolved_at: now,
        resolution_note: req.status === "denied" ? `${partner} a confirmé ne pas être à l'origine de cette demande${via}.` : `${partner} a confirmé être à l'origine de cette demande${via}.`,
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
      await db.from("bank_accounts").update({ verification: isGuest ? "callback_ok" : "partner_confirmed", verified_at: now }).eq("id", p.bank_account_id).eq("organization_id", req.requester_org_id);
    }
  }
  if (req.subject_type === "bank_account" && req.subject_id) {
    const { data: b } = await db.from("bank_accounts").select("iban").eq("id", req.subject_id).eq("organization_id", req.requester_org_id).maybeSingle();
    iban = b?.iban ?? null;
    if (req.status === "confirmed") {
      await db.from("bank_accounts").update({ verification: isGuest ? "callback_ok" : "partner_confirmed", verified_at: now }).eq("id", req.subject_id).eq("organization_id", req.requester_org_id);
    }
  }
  if (!iban) {
    const { verificationSecret } = await import("./verification");
    iban = (await verificationSecret(req.id))?.iban ?? ctx.iban ?? null;
  }

  if (req.status === "denied") {
    const ids: [string, string][] = [];
    if (fromAddress) ids.push(["email", fromAddress], ["domain", fromAddress.split("@")[1]]);
    if (iban) ids.push(["iban", iban]);
    for (const [kind, raw] of ids) await db.rpc("report_identifier_system", { org: req.requester_org_id, kind, raw, verdict: "fraud" });

    const notifications: { organization_id: string; kind: string; title: string; body: string; link: string }[] = [];
    // Le partenaire n'est prévenu de l'usurpation que s'il a un espace Sentinelle.
    if (req.target_org_id) {
      notifications.push({
        organization_id: req.target_org_id,
        kind: "impersonation",
        title: `Usurpation : quelqu'un se fait passer pour vous auprès de ${requester?.name ?? "un client"}`,
        body: fromAddress
          ? `Un mail envoyé depuis « ${fromAddress} » a été démenti par votre équipe. Prévenez vos autres clients si besoin.`
          : "Une demande de paiement à votre nom a été démentie par votre équipe.",
        link: "/reseau",
      });
    }
    notifications.push({
      organization_id: req.requester_org_id,
      kind: "verification",
      title: `${partner} confirme : ce n'est pas eux`,
      body: "La fraude est confirmée et les identifiants ont été signalés à la communauté. Ne donnez pas suite.",
      link: req.alert_id ? `/alerts/${req.alert_id}` : "/reseau",
    });
    await db.from("org_notifications").insert(notifications);

    // Alerte de quartier : les autres clients de ce partenaire sont prévenus (sans jamais nommer le demandeur).
    const { data: alertRow } = req.alert_id ? await db.from("alerts").select("category").eq("id", req.alert_id).maybeSingle() : { data: null };
    await broadcastFraudForCounterparty({
      reporterOrgId: req.requester_org_id,
      counterpartyId: req.counterparty_id,
      partnerOrgId: req.target_org_id,
      identifiers: ids.map(([kind, value]) => ({ kind: kind as "email" | "domain" | "iban", value })),
      category: iban ? "fake_rib" : alertRow?.category === "ceo_fraud" ? "ceo_fraud" : "phishing",
      confirmedByPartner: true,
    });
  } else {
    if (fromAddress && req.counterparty_id) {
      const domain = fromAddress.split("@")[1];
      const { data: tiers } = await db.from("counterparties").select("email_domains").eq("id", req.counterparty_id).eq("organization_id", req.requester_org_id).single();
      if (tiers && !tiers.email_domains.includes(domain)) {
        await db.from("counterparties").update({ email_domains: [...tiers.email_domains, domain] }).eq("id", req.counterparty_id).eq("organization_id", req.requester_org_id);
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
    metadata: { channel: isGuest ? `guest_${req.guest_channel ?? "link"}` : "network" },
  });
}
