import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { safeNext } from "@/lib/safe-next";

/**
 * AIGUILLAGE APRÈS CONNEXION : trois parcours bien séparés.
 *  - entreprise (organizations.kind = company)            → console « / » ;
 *  - partenaire (banque, cabinet, assureur : kind ≠ company) → « /portefeuille » ;
 *  - équipe Sentinelle (staff_members), sans entreprise     → « /admin » (activation de la double authentification si besoin) ;
 *  - compte sans rien                                        → « /onboarding » (explique comment être inscrit).
 * Un lien précis demandé avant la connexion (`next`, autre que « / ») reste prioritaire.
 */
export type AccountKind = "company" | "partner" | "staff" | "none";

export async function accountKind(userId: string): Promise<AccountKind> {
  const db = createAdminClient();
  const [{ data: m }, { data: staff }] = await Promise.all([
    db.from("organization_members").select("organizations(kind)").eq("user_id", userId).eq("is_active", true).order("created_at").limit(1).maybeSingle(),
    db.from("staff_members").select("role").eq("user_id", userId).maybeSingle(),
  ]);
  const kind = (m?.organizations as unknown as { kind?: string } | null)?.kind;
  if (kind) return kind === "company" ? "company" : "partner";
  if (staff) return "staff";
  return "none";
}

export const HOME: Record<AccountKind, string> = { company: "/", partner: "/portefeuille", staff: "/admin", none: "/onboarding" };

/** Destination après connexion : le lien demandé s'il est précis, sinon l'accueil du parcours. */
export async function homeFor(userId: string, next?: string | null): Promise<string> {
  const target = safeNext(next ?? "/");
  if (target !== "/") return target;
  return HOME[await accountKind(userId)];
}
