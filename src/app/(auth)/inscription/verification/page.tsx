import type { Metadata } from "next";
import { getSession } from "@/core/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { env } from "@/lib/env";
import { AccountVerification } from "./steps";

export const metadata: Metadata = { title: "Vérifier mon compte" };

/** Après l'inscription : on vérifie la personne, son lien avec l'entreprise et son téléphone (étapes 4 à 6). */
export default async function VerificationPage() {
  const s = await getSession();
  const db = createAdminClient();
  const [{ data: m }, { data: att }, { data: phoneDevice }] = await Promise.all([
    db.from("organization_members").select("identity_method, identity_verified_at, org_link_method, org_link_verified_at, phone, phone_verified_at, signup_claim, mandate_name, mandate_email, signup_signals").eq("id", s.member.id).single(),
    db.from("partner_portfolios").select("id").eq("client_org_id", s.organization.id).eq("status", "active").eq("attest_identity", true).limit(1).maybeSingle(),
    db.from("user_devices").select("label").eq("user_id", s.userId).eq("trusted_phone", true).is("revoked_at", null).maybeSingle(),
  ]);
  return (
    <AccountVerification
      companyName={s.organization.name}
      fullName={s.member.fullName}
      email={s.email}
      identity={m?.identity_verified_at ? m.identity_method : null}
      orgLink={m?.org_link_verified_at ? m.org_link_method : null}
      phone={phoneDevice ? `${phoneDevice.label}, associé par QR code` : m?.phone_verified_at && m.phone ? m.phone.replace(/^(\+33|0)(\d)(\d{2})\d{4}(\d{2})$/, "0$2 $3 •• •• $4") : null}
      demo={env.DEMO_MODE}
      partnerAttest={!!att}
      mandate={m?.signup_claim === "mandated" && m.mandate_name ? { name: m.mandate_name, email: m.mandate_email ?? "" } : null}
      signals={Array.isArray(m?.signup_signals) ? (m.signup_signals as { text: string }[]).map((x) => x.text) : []}
    />
  );
}
