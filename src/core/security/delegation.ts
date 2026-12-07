import "server-only";
import { audit } from "@/core/audit/log";
import { hashToken, newToken } from "@/core/network/identity";
import { createAdminClient } from "@/lib/supabase/admin";
import { env } from "@/lib/env";
import { sendMail } from "./mailer";

/**
 * DÉLÉGATION DU DIRIGEANT (étape 5, quand la personne inscrite n'est pas elle-même dirigeante).
 * Le dirigeant reçoit un mail avec un lien à usage unique (7 jours) : il voit QUI demande, pour QUELLE entreprise,
 * et répond « Je confirme » ou « Je ne connais pas cette demande ». Aucune connexion ne lui est demandée.
 * Garde-fous :
 *  - l'adresse du dirigeant doit être sur le MÊME domaine que l'adresse professionnelle (déjà prouvée) du demandeur,
 *    et différente de celle-ci : un fraudeur ne peut pas se valider lui-même avec une boîte personnelle ;
 *  - le domaine de cette adresse doit exister depuis au moins 90 jours (RDAP) : sinon un fraudeur qui a acheté
 *    un domaine sosie la veille pourrait se créer deux boîtes et valider sa propre délégation ;
 *  - seul l'empreinte du lien est stockée (table signup_challenges, type « delegation ») ;
 *  - un refus est tracé, ajouté aux signaux du compte, et laisse le lien avec l'entreprise non prouvé.
 */
const TTL_MS = 7 * 86_400_000;

export type DelegationStatus = "none" | "pending" | "accepted" | "refused" | "expired";

const domainOf = (email: string) => email.split("@")[1]?.toLowerCase() ?? "";

const MIN_DOMAIN_DAYS = 90;
export const RECENT_DOMAIN_ERROR =
  "Le domaine de votre adresse est trop récent (ou son ancienneté n'a pas pu être vérifiée) pour qu'une délégation par mail suffise : choisissez le code par courrier au siège.";

/**
 * Le domaine des adresses peut-il servir à une délégation ?
 * 1. signal « domaine récent » relevé à l'inscription (organization_members.signup_signals) → non ;
 * 2. sinon, âge du domaine au registre (RDAP) : moins de 90 jours → non ; inconnu → non, sauf en démo
 *    (les domaines fictifs .test n'existent pas au registre ; les sosies de la démo ont un âge simulé).
 */
async function domainAllowsDelegation(memberId: string, domain: string): Promise<boolean> {
  const db = createAdminClient();
  const { data: m } = await db.from("organization_members").select("signup_signals").eq("id", memberId).maybeSingle();
  const signals = Array.isArray(m?.signup_signals) ? (m.signup_signals as { kind?: string; code?: string }[]) : [];
  if (signals.some((x) => x?.kind === "recent_domain" || x?.code === "recent_domain")) return false;
  const { domainAge } = await import("@/core/lookups/domain-age");
  const age = await domainAge(domain).catch(() => null);
  if (!age) return env.DEMO_MODE;
  return age.days >= MIN_DOMAIN_DAYS;
}

export async function requestDelegation(member: { id: string; organizationId: string; userId: string; fullName: string; email: string; jobTitle?: string | null }, leaderEmail: string) {
  const to = leaderEmail.trim().toLowerCase();
  if (to === member.email.toLowerCase()) return { error: "Indiquez l'adresse du dirigeant, pas la vôtre." } as const;
  if (domainOf(to) !== domainOf(member.email)) {
    return { error: `L'adresse du dirigeant doit être sur le domaine de l'entreprise (@${domainOf(member.email)}), comme la vôtre. Sinon, choisissez le code par courrier au siège.` } as const;
  }
  if (!(await domainAllowsDelegation(member.id, domainOf(member.email)))) {
    await audit({ organizationId: member.organizationId, actorUserId: member.userId, action: "account.delegation_blocked", metadata: { reason: "recent_or_unknown_domain" } });
    return { error: RECENT_DOMAIN_ERROR, recentDomain: true } as const;
  }

  const db = createAdminClient();
  const { data: org } = await db.from("organizations").select("name, siren").eq("id", member.organizationId).single();
  // Une seule demande en cours : les précédentes sont annulées
  await db.from("signup_challenges").update({ expires_at: new Date().toISOString() }).eq("member_id", member.id).eq("kind", "delegation").is("used_at", null);
  const { token, hash } = newToken();
  await db.from("signup_challenges").insert({ member_id: member.id, kind: "delegation", target: to, code_hash: hash, expires_at: new Date(Date.now() + TTL_MS).toISOString() });

  const url = `${env.APP_URL.replace(/\/$/, "")}/delegation/${token}`;
  const company = `${org?.name ?? "votre entreprise"}${org?.siren ? ` (SIREN ${org.siren.replace(/(\d{3})(?=\d)/g, "$1 ")})` : ""}`;
  const sent = await sendMail({
    to,
    subject: `${member.fullName} demande à agir pour ${org?.name ?? "votre entreprise"} sur Sentinelle`,
    text:
      `Bonjour,\n\n${member.fullName}${member.jobTitle ? `, ${member.jobTitle},` : ""} (${member.email}) vient de créer l'espace Sentinelle de ${company} et indique agir pour votre compte, en tant que dirigeant.\n\n` +
      `Sentinelle protège les entreprises contre la fraude au faux RIB et l'usurpation. Avant de lui confier l'espace, nous vous demandons de confirmer :\n${url}\n\n` +
      `Si vous ne connaissez pas cette demande, ouvrez le lien et cliquez sur « Je ne connais pas cette demande » : l'accès restera bloqué.\n\n` +
      `Le lien est valable 7 jours. Sentinelle ne vous demandera jamais de mot de passe ni de code par téléphone.\n\nL'équipe Sentinelle`,
  });

  await audit({ organizationId: member.organizationId, actorUserId: member.userId, action: "account.delegation_requested", metadata: { mailed: sent } });
  if (!sent && !env.DEMO_MODE) return { error: "Le mail n'a pas pu partir. Réessayez dans un instant, ou choisissez le code par courrier au siège." } as const;
  // Démo : les adresses sont fictives, le lien est montré à l'écran (clairement étiqueté)
  return { ok: true, to, demoUrl: env.DEMO_MODE ? url : undefined } as const;
}

/** Où en est la délégation de ce membre (pour l'écran de vérification). */
export async function delegationStatus(memberId: string): Promise<{ status: DelegationStatus; to?: string }> {
  const db = createAdminClient();
  const { data: c } = await db.from("signup_challenges").select("target, used_at, expires_at").eq("member_id", memberId).eq("kind", "delegation").order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (!c) return { status: "none" };
  if (c.used_at) {
    const { data: m } = await db.from("organization_members").select("org_link_method, org_link_verified_at").eq("id", memberId).single();
    return { status: m?.org_link_verified_at && m.org_link_method === "delegation" ? "accepted" : "refused", to: c.target ?? undefined };
  }
  if (new Date(c.expires_at) < new Date()) return { status: "expired", to: c.target ?? undefined };
  return { status: "pending", to: c.target ?? undefined };
}

/** Ce que voit le dirigeant en ouvrant le lien : le strict nécessaire. */
export async function readDelegation(token: string) {
  const db = createAdminClient();
  const { data: c } = await db.from("signup_challenges").select("id, member_id, target, used_at, expires_at").eq("kind", "delegation").eq("code_hash", hashToken(token)).maybeSingle();
  if (!c) return null;
  const { data: m } = await db.from("organization_members").select("full_name, email, job_title, mandate_name, organization_id, org_link_method, org_link_verified_at").eq("id", c.member_id).single();
  if (!m) return null;
  const { data: org } = await db.from("organizations").select("name, siren").eq("id", m.organization_id).single();
  return {
    id: c.id,
    memberId: c.member_id,
    organizationId: m.organization_id,
    leaderEmail: c.target ?? "",
    requester: { name: m.full_name, email: m.email, jobTitle: m.job_title as string | null },
    leaderName: m.mandate_name as string | null,
    company: { name: org?.name ?? "", siren: org?.siren as string | null },
    state: c.used_at ? (m.org_link_method === "delegation" && m.org_link_verified_at ? "accepted" : "refused") : new Date(c.expires_at) < new Date() ? "expired" : "pending",
  } as const;
}

export async function answerDelegation(token: string, answer: "accept" | "refuse") {
  const d = await readDelegation(token);
  if (!d) return { error: "Lien invalide." } as const;
  if (d.state !== "pending") return { error: d.state === "expired" ? "Ce lien a expiré." : "Vous avez déjà répondu à cette demande." } as const;
  const db = createAdminClient();
  // Usage unique, même en cas de double clic : seule la première réponse compte
  const { data: used } = await db.from("signup_challenges").update({ used_at: new Date().toISOString() }).eq("id", d.id).is("used_at", null).select("id");
  if (!used?.length) return { error: "Vous avez déjà répondu à cette demande." } as const;

  if (answer === "accept") {
    await db.from("organization_members").update({ org_link_method: "delegation", org_link_verified_at: new Date().toISOString() }).eq("id", d.memberId);
    const { recomputeLevel } = await import("@/core/network/registry");
    await recomputeLevel(d.organizationId);
    await audit({ organizationId: d.organizationId, actorUserId: null, actorKind: "system", action: "account.org_link_verified", metadata: { method: "delegation", leader_email: d.leaderEmail } });
    await sendMail({
      to: d.requester.email,
      subject: "Votre délégation est validée",
      text: `Bonjour,\n\n${d.leaderName ?? "Le dirigeant"} (${d.leaderEmail}) a confirmé que vous agissez pour ${d.company.name}. Votre lien avec l'entreprise est prouvé.\n\n${env.APP_URL}/inscription/verification\n\nL'équipe Sentinelle`,
    });
  } else {
    const { data: m } = await db.from("organization_members").select("signup_signals").eq("id", d.memberId).single();
    const signals = Array.isArray(m?.signup_signals) ? m.signup_signals : [];
    await db.from("organization_members").update({ signup_signals: [...signals, { code: "delegation_refused", text: `Le dirigeant (${d.leaderEmail}) a déclaré ne pas connaître cette demande.` }] }).eq("id", d.memberId);
    await audit({ organizationId: d.organizationId, actorUserId: null, actorKind: "system", action: "account.delegation_refused", metadata: { leader_email: d.leaderEmail } });
    await sendMail({
      to: d.requester.email,
      subject: "Votre délégation n'a pas été validée",
      text: `Bonjour,\n\nLa personne contactée (${d.leaderEmail}) n'a pas confirmé que vous agissez pour ${d.company.name}. Les actions sensibles restent bloquées.\n\nS'il s'agit d'une erreur, parlez-en avec votre dirigeant, puis refaites la demande, ou prouvez votre lien par un code envoyé par courrier au siège.\n\nL'équipe Sentinelle`,
    });
  }
  return { ok: answer } as const;
}
