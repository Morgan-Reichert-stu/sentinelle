import type { Metadata } from "next";
import { getSession } from "@/core/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { AccountVerification } from "./steps";

export const metadata: Metadata = { title: "Vérifier mon compte" };

/** Après l'inscription : on vérifie la personne, son lien avec l'entreprise et son téléphone (étapes 4 à 6). */
export default async function VerificationPage() {
  const s = await getSession();
  const db = createAdminClient();
  const [{ data: m }, { data: att }] = await Promise.all([
    db.from("organization_members").select("identity_method, identity_verified_at, org_link_method, org_link_verified_at, phone, phone_verified_at").eq("id", s.member.id).single(),
    db.from("partner_portfolios").select("id").eq("client_org_id", s.organization.id).eq("status", "active").eq("attest_identity", true).limit(1).maybeSingle(),
  ]);
  return (
    <AccountVerification
      companyName={s.organization.name}
      fullName={s.member.fullName}
      email={s.email}
      identity={m?.identity_verified_at ? m.identity_method : null}
      orgLink={m?.org_link_verified_at ? m.org_link_method : null}
      phone={m?.phone_verified_at && m.phone ? m.phone.replace(/^(\+33|0)(\d)(\d{2})\d{4}(\d{2})$/, "0$2 $3 •• •• $4") : null}
      partnerAttest={!!att}
    />
  );
}
