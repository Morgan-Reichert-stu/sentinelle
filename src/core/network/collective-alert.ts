import "server-only";
import { createHmac } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { audit } from "@/core/audit/log";
import { maskIban, normalizeIban } from "@/lib/iban";
import { looksLikeSiren } from "@/lib/siren";

/**
 * ALERTE DE QUARTIER — quand une entreprise confirme une fraude au nom d'un
 * partenaire X (faux IBAN, domaine sosie, faux expéditeur), toutes les AUTRES
 * entreprises du réseau qui ont X dans leurs tiers sont prévenues tout de suite
 * dans « À traiter ».
 *
 * Confidentialité (règle de la maison) :
 *  - on ne dit JAMAIS qui a signalé : « une entreprise du réseau » ;
 *  - aucune donnée du déclarant (montant, mail, nom) n'est copiée ;
 *  - IBAN toujours masqués ; le domaine sosie est montré en entier (c'est lui
 *    qu'il faut reconnaître) ; adresse mail partiellement masquée.
 *
 * Destinataires (client admin, requêtes indexées, déclarant exclu) :
 *  - fiches tiers ayant le même SIREN que X ;
 *  - ou dont les domaines connus recoupent les domaines légitimes de X ;
 *  - ou dont un IBAN enregistré est le faux IBAN signalé.
 * Déduplication : une alerte par (destinataire, tiers, identifiant) sur 30 jours.
 */

export type BroadcastIdentifier = { kind: "iban" | "domain" | "email"; value: string };
export type BroadcastCategory = "fake_rib" | "ceo_fraud" | "phishing" | "fake_advisor" | "investment_scam" | "other";
const CATEGORIES: BroadcastCategory[] = ["fake_rib", "ceo_fraud", "phishing", "fake_advisor", "investment_scam", "other"];

export type BroadcastInput = {
  reporterOrgId: string;
  /** Nom du partenaire usurpé (null : signalement d'un IBAN sans partenaire désigné ; le nom de la fiche du destinataire est alors utilisé) */
  counterpartyName: string | null;
  counterpartySiren?: string | null;
  legitDomains?: string[];
  identifiers: BroadcastIdentifier[];
  category: string;
  /** Espace Sentinelle du partenaire usurpé, s'il en a un (exclu des destinataires, fournit l'IBAN certifié) */
  partnerOrgId?: string | null;
  /** Le partenaire lui-même a démenti (« Ce n'est pas nous ») */
  confirmedByPartner?: boolean;
};

type MaskedIdentifier = { kind: "iban" | "domain" | "email"; display: string; role: "fraud" | "certified" };

const DEDUP_DAYS = 30;
// Empreinte avec clé (HMAC) : un identifiant à faible entropie (téléphone) ne se retrouve pas par force brute.
// Clé dérivée du secret serveur ; ces empreintes ne servent qu'à éviter les doublons sur 14 jours.
const hashOf = (kind: string, value: string) =>
  createHmac("sha256", `broadcast:${process.env.SUPABASE_SERVICE_ROLE_KEY ?? ""}`).update(`${kind}:${value}`).digest("hex");
const domainOf = (email: string) => email.split("@")[1]?.toLowerCase() ?? "";
const normDomain = (d: string) => d.trim().toLowerCase().replace(/^www\./, "");

function maskEmail(email: string) {
  const [local, domain] = email.split("@");
  return `${local.slice(0, 1)}•••@${domain}`;
}

function normalize(ids: BroadcastIdentifier[], legit: Set<string>): BroadcastIdentifier[] {
  const out = new Map<string, BroadcastIdentifier>();
  for (const id of ids) {
    const raw = id.value?.trim();
    if (!raw) continue;
    let value: string;
    if (id.kind === "iban") value = normalizeIban(raw);
    else if (id.kind === "domain") value = normDomain(raw);
    else value = raw.toLowerCase();
    // Un domaine légitime (boîte piratée, usurpation d'en-tête) n'est pas un « sosie » à éviter.
    if (id.kind === "domain" && legit.has(value)) continue;
    if (!value) continue;
    out.set(`${id.kind}:${value}`, { kind: id.kind, value });
  }
  return [...out.values()];
}

/** Diffuse une alerte réseau. Ne lève jamais d'erreur : une diffusion ratée ne doit pas casser la résolution. */
export async function broadcastFraud(input: BroadcastInput): Promise<{ recipients: number; created: number }> {
  try {
    return await run(input);
  } catch (e) {
    console.error("[alerte réseau] diffusion impossible", (e as Error).message);
    return { recipients: 0, created: 0 };
  }
}

/**
 * Un seul signalement ne doit pas pouvoir faire peur à tout un réseau (dénigrement d'un vrai fournisseur,
 * puis envoi du « nouveau RIB ») : on diffuse seulement si le partenaire lui-même a démenti, ou si le
 * déclarant est une entreprise dont le domaine est certifié (niveau 2 et plus).
 */
export const MIN_REPORTER_LEVEL = 2;

async function run(input: BroadcastInput) {
  const db = createAdminClient();
  if (!input.confirmedByPartner) {
    const { data: reporter } = await db.from("organizations").select("certification_level").eq("id", input.reporterOrgId).maybeSingle();
    if ((reporter?.certification_level ?? 0) < MIN_REPORTER_LEVEL) return { recipients: 0, created: 0 };
  }
  const category: BroadcastCategory = (CATEGORIES as string[]).includes(input.category) ? (input.category as BroadcastCategory) : "other";
  const siren = looksLikeSiren(input.counterpartySiren) ? input.counterpartySiren : null;

  // Espace Sentinelle du partenaire usurpé : par identifiant, sinon par SIREN
  let partnerOrgId = input.partnerOrgId ?? null;
  if (!partnerOrgId && siren) {
    const { data } = await db.from("organizations").select("id").eq("siren", siren).maybeSingle();
    partnerOrgId = data?.id ?? null;
  }
  const { data: channels } = partnerOrgId
    ? await db.from("org_channels").select("kind, value").eq("organization_id", partnerOrgId).eq("status", "verified").in("kind", ["domain", "iban"])
    : { data: [] as { kind: string; value: string }[] };
  const legit = new Set([...(input.legitDomains ?? []), ...(channels ?? []).filter((c) => c.kind === "domain").map((c) => c.value)].map(normDomain).filter(Boolean));
  const certifiedIban = (channels ?? []).find((c) => c.kind === "iban")?.value ?? null;

  const ids = normalize(input.identifiers, legit);
  if (!ids.length) return { recipients: 0, created: 0 };
  const fraudIbans = ids.filter((i) => i.kind === "iban").map((i) => i.value);
  const excluded = new Set([input.reporterOrgId, partnerOrgId].filter(Boolean) as string[]);

  // --- Destinataires : trois recherches en parallèle, déclarant et partenaire exclus
  type Cp = { id: string; organization_id: string; name: string };
  const [bySiren, byDomain, byIban] = await Promise.all([
    siren ? db.from("counterparties").select("id, organization_id, name").eq("siren", siren).neq("organization_id", input.reporterOrgId).limit(500) : Promise.resolve({ data: [] as Cp[] }),
    legit.size ? db.from("counterparties").select("id, organization_id, name").overlaps("email_domains", [...legit]).neq("organization_id", input.reporterOrgId).limit(500) : Promise.resolve({ data: [] as Cp[] }),
    fraudIbans.length ? db.from("bank_accounts").select("counterparty_id, organization_id").in("iban", fraudIbans).neq("organization_id", input.reporterOrgId).limit(500) : Promise.resolve({ data: [] as { counterparty_id: string; organization_id: string }[] }),
  ]);
  const targets = new Map<string, Cp & { holdsIban: boolean }>();
  for (const c of [...(bySiren.data ?? []), ...(byDomain.data ?? [])]) {
    if (!excluded.has(c.organization_id)) targets.set(c.id, { ...c, holdsIban: false });
  }
  const ibanCpIds = [...new Set((byIban.data ?? []).filter((b) => !excluded.has(b.organization_id)).map((b) => b.counterparty_id))];
  const missing = ibanCpIds.filter((id) => !targets.has(id));
  if (missing.length) {
    const { data } = await db.from("counterparties").select("id, organization_id, name").in("id", missing);
    for (const c of data ?? []) targets.set(c.id, { ...c, holdsIban: false });
  }
  for (const id of ibanCpIds) {
    const t = targets.get(id);
    if (t) t.holdsIban = true;
  }
  if (!targets.size) return { recipients: 0, created: 0 };

  // --- Déduplication : identifiants déjà diffusés à ce destinataire, pour ce tiers, depuis 30 jours
  const since = new Date(Date.now() - DEDUP_DAYS * 86_400_000).toISOString();
  const recipientOrgs = [...new Set([...targets.values()].map((t) => t.organization_id))];
  const { data: recent } = await db
    .from("network_broadcasts")
    .select("organization_id, counterparty_id, identifier_hashes")
    .in("organization_id", recipientOrgs)
    .gte("created_at", since);
  const seen = new Set<string>();
  for (const r of recent ?? []) for (const h of r.identifier_hashes) seen.add(`${r.organization_id}|${r.counterparty_id}|${h}`);

  const masked = (i: BroadcastIdentifier): MaskedIdentifier => ({
    kind: i.kind,
    role: "fraud",
    display: i.kind === "iban" ? maskIban(i.value) : i.kind === "email" ? maskEmail(i.value) : i.value,
  });
  const certifiedMasked = certifiedIban ? maskIban(certifiedIban) : null;

  const rows = [];
  for (const t of targets.values()) {
    const fresh = ids.filter((i) => !seen.has(`${t.organization_id}|${t.id}|${hashOf(i.kind, i.value)}`));
    if (!fresh.length) continue;
    const name = input.counterpartyName || t.name;
    const { title, body } = compose({ name, ids: fresh, category, certifiedMasked, legit: [...legit], holdsIban: t.holdsIban, confirmedByPartner: !!input.confirmedByPartner });
    const shown: MaskedIdentifier[] = fresh.map(masked);
    if (certifiedMasked && fresh.some((i) => i.kind === "iban")) shown.push({ kind: "iban", display: certifiedMasked, role: "certified" });
    rows.push({
      organization_id: t.organization_id,
      counterparty_id: t.id,
      category,
      title,
      body,
      identifiers_masked: shown,
      identifier_hashes: fresh.map((i) => hashOf(i.kind, i.value)),
      holds_fraud_iban: t.holdsIban && fresh.some((i) => i.kind === "iban"),
    });
  }
  if (rows.length) {
    const { error } = await db.from("network_broadcasts").insert(rows);
    if (error) throw new Error(error.message);
  }

  // Journal du déclarant : un compte, jamais les destinataires ni les valeurs
  await audit({
    organizationId: input.reporterOrgId,
    actorKind: "system",
    action: "network.collective_alert",
    metadata: { category, identifiers: ids.map((i) => i.kind), recipients: new Set(rows.map((r) => r.organization_id)).size },
  });
  return { recipients: new Set(rows.map((r) => r.organization_id)).size, created: rows.length };
}

function compose(o: {
  name: string;
  ids: BroadcastIdentifier[];
  category: BroadcastCategory;
  certifiedMasked: string | null;
  legit: string[];
  holdsIban: boolean;
  confirmedByPartner: boolean;
}) {
  const ibans = o.ids.filter((i) => i.kind === "iban");
  const domains = [...new Set([...o.ids.filter((i) => i.kind === "domain").map((i) => i.value), ...o.ids.filter((i) => i.kind === "email").map((i) => domainOf(i.value))])].filter((d) => d && !o.legit.includes(d));
  const proof = o.confirmedByPartner ? `${o.name} a confirmé que ce n'était pas lui.` : "Elle l'a signalé comme une fraude.";
  const official = o.legit.length ? ` N'écrivez qu'aux adresses habituelles en @${o.legit[0]}.` : "";

  if (ibans.length) {
    const title = `Alerte réseau : un faux RIB circule au nom de ${o.name}`;
    const lines = [
      `Une entreprise du réseau a reçu une demande de paiement vers un IBAN (${maskIban(ibans[0].value)}) qui n'appartient pas à ${o.name}. ${proof}`,
      o.holdsIban ? `Attention : cet IBAN figure dans votre fiche ${o.name}. Retirez-le avant tout paiement.` : "",
      o.certifiedMasked
        ? `Vérifiez l'IBAN avant tout paiement à ${o.name} : seul l'IBAN certifié ${o.certifiedMasked} est valable.`
        : `Vérifiez l'IBAN avant tout paiement à ${o.name} : en cas de doute, appelez votre contact habituel au numéro que vous connaissez.`,
      domains.length ? `Les messages viennent de « ${domains.join(" », « ")} », qui n'est pas un domaine de ${o.name}.` : "",
    ];
    return { title, body: lines.filter(Boolean).join("\n") };
  }

  const title =
    o.category === "ceo_fraud" ? `Alerte réseau : quelqu'un se fait passer pour ${o.name}` : `Alerte réseau : un faux expéditeur se fait passer pour ${o.name}`;
  const lines = [
    domains.length
      ? `Une entreprise du réseau a reçu des messages depuis « ${domains.join(" », « ")} », qui imite ${o.name}. ${proof}`
      : `Une entreprise du réseau a reçu un faux message au nom de ${o.name}. ${proof}`,
    `Ne répondez pas à ces messages et ne changez aucune coordonnée bancaire sur leur demande.${official}`,
  ];
  return { title, body: lines.join("\n") };
}

/**
 * Variante pratique : le déclarant désigne SA fiche tiers (outcome du réseau,
 * signalement dans la base de menaces). On en tire nom, SIREN et domaines connus.
 */
export async function broadcastFraudForCounterparty(o: {
  reporterOrgId: string;
  counterpartyId: string | null;
  partnerOrgId?: string | null;
  identifiers: BroadcastIdentifier[];
  category: string;
  confirmedByPartner?: boolean;
}) {
  const db = createAdminClient();
  const { data: cp } = o.counterpartyId
    ? await db.from("counterparties").select("name, siren, email_domains").eq("id", o.counterpartyId).eq("organization_id", o.reporterOrgId).maybeSingle()
    : { data: null };
  let name = cp?.name ?? null;
  if (!name && o.partnerOrgId) {
    const { data } = await db.from("organizations").select("name").eq("id", o.partnerOrgId).maybeSingle();
    name = data?.name ?? null;
  }
  return broadcastFraud({
    reporterOrgId: o.reporterOrgId,
    counterpartyName: name,
    counterpartySiren: cp?.siren ?? null,
    legitDomains: cp?.email_domains ?? [],
    identifiers: o.identifiers,
    category: o.category,
    partnerOrgId: o.partnerOrgId ?? null,
    confirmedByPartner: o.confirmedByPartner,
  });
}
