import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { can, type Permission, type Role } from "./permissions";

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

  if (!m) redirect("/onboarding");

  const org = m.organizations as unknown as { id: string; name: string; email_domains: string[]; kind: OrgKind };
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
  };
});

/** Exige une permission ; sinon erreur (à utiliser dans les Server Actions). */
export async function requirePermission(permission: Permission): Promise<Session> {
  const session = await getSession();
  if (!can(session.member.role, permission)) {
    throw new Error(`Permission refusée : ${permission}`);
  }
  return session;
}
