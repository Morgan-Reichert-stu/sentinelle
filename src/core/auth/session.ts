import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { activeSanction, sanctionGuard, type Sanction } from "@/core/staff/sanctions";
import { readonlyGuard } from "@/core/staff/features";
import { can, type Permission, type Role } from "./permissions";

/** Sanction active de l'entreprise (posée par l'équipe Sentinelle), lue une fois par requête. */
const sanctionOf = cache(async (orgId: string): Promise<Sanction | null> => activeSanction(orgId).catch(() => null));

export type Member = {
  id: string;
  organizationId: string;
  fullName: string;
  email: string;
  role: Role;
  approvalLimit: number;
  managerId: string | null;
};

export type OrgKind = "company" | "accountant" | "insurer" | "bank";
export type Organization = { id: string; name: string; emailDomains: string[]; kind: OrgKind };

export type Session = {
  userId: string;
  email: string;
  member: Member;
  organization: Organization;
  /** Sanction active la plus grave (avertissement, réseau restreint, suspension), ou null. */
  sanction: Sanction | null;
};

/**
 * Couche d'accès aux données (DAL) : point d'entrée UNIQUE pour savoir qui est
 * connecté et dans quelle entreprise. Mise en cache pour la durée de la requête.
 * - Pas connecté            -> /login
 * - Connecté sans entreprise -> /onboarding
 */
export const getSession = cache(async (): Promise<Session> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  // Double authentification activée mais pas confirmée pour cette session (le proxy ne voit pas
  // les redirections faites par une action serveur : on revérifie ici, sans appel réseau)
  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal?.nextLevel === "aal2" && aal.currentLevel !== "aal2") redirect("/login/2fa");

  const { data: m } = await supabase
    .from("organization_members")
    .select("id, organization_id, full_name, email, role, approval_limit, manager_id, organizations(id, name, email_domains, kind)")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .order("created_at")
    .limit(1)
    .maybeSingle();

  if (!m) {
    // Parcours séparés : un membre de l'équipe Sentinelle sans entreprise va à sa console, pas à « aucune entreprise »
    const { data: staff } = await createAdminClient().from("staff_members").select("role").eq("user_id", user.id).maybeSingle();
    redirect(staff ? "/admin" : "/onboarding");
  }

  const org = m.organizations as unknown as { id: string; name: string; email_domains: string[]; kind: OrgKind };
  const sanction = await sanctionOf(org.id);
  // Accès fermé par l'équipe Sentinelle : plus de console du tout
  if (sanction?.kind === "banned") redirect("/compte-suspendu");
  return {
    userId: user.id,
    email: user.email ?? "",
    member: {
      id: m.id,
      organizationId: m.organization_id,
      fullName: m.full_name,
      email: m.email,
      role: m.role as Role,
      approvalLimit: Number(m.approval_limit),
      managerId: m.manager_id,
    },
    organization: { id: org.id, name: org.name, emailDomains: org.email_domains, kind: org.kind ?? "company" },
    sanction,
  };
});

/** Permissions de simple lecture : toutes les autres écrivent (bloquées en suspension et en lecture seule générale). */
const READ_PERMISSIONS: ReadonlySet<Permission> = new Set<Permission>(["audit.read", "finance.read", "mail.read"]);

/**
 * Exige une permission ; sinon erreur (à utiliser dans les Server Actions).
 * Pour une permission qui écrit : refusée aussi si l'entreprise est suspendue (lecture seule)
 * ou si Sentinelle est en lecture seule générale (coupe-circuit de l'équipe).
 */
export async function requirePermission(permission: Permission): Promise<Session> {
  const session = await getSession();
  if (!can(session.member.role, permission)) {
    throw new Error(`Permission refusée : ${permission}`);
  }
  if (!READ_PERMISSIONS.has(permission)) {
    // Refus « métier » (sanction, maintenance) : on explique sur une page dédiée plutôt qu'une page d'erreur.
    // redirect() fonctionne aussi depuis une action serveur.
    if (await sanctionGuard(session.organization.id, "write")) redirect("/lecture-seule");
    if (await readonlyGuard()) redirect("/lecture-seule?motif=maintenance");
  }
  return session;
}
