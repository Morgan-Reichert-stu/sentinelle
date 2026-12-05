import type { Metadata } from "next";
import { getSession } from "@/core/auth/session";
import { can } from "@/core/auth/permissions";
import { partnerProfile } from "@/core/network/registry";
import { createClient } from "@/lib/supabase/server";
import { ActionForm } from "@/components/network/action-form";
import { ProfileView } from "@/components/network/profile-view";
import { updatePage } from "../actions";

export const metadata: Metadata = { title: "Ma page entreprise" };

const field = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm";

export default async function CompanyPageEditor() {
  const session = await getSession();
  const supabase = await createClient();
  const { data: org } = await supabase.from("organizations").select("description, website, payment_terms, security_policy").eq("id", session.organization.id).single();
  const profile = await partnerProfile(session.organization.id);

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_1.2fr]">
      <section className="h-fit rounded-3xl border border-slate-200 p-5">
        <h2 className="font-semibold">Informations publiques</h2>
        <p className="mb-4 text-sm text-slate-500">Visibles par vos partenaires du réseau. Les coordonnées certifiées se gèrent dans l&apos;onglet Certification.</p>
        {can(session.member.role, "network.manage") ? (
          <ActionForm action={updatePage} submit="Enregistrer">
            <Field label="Présentation"><textarea name="description" rows={3} maxLength={600} defaultValue={org?.description ?? ""} className={field} /></Field>
            <Field label="Site web"><input name="website" maxLength={200} defaultValue={org?.website ?? ""} className={field} /></Field>
            <Field label="Conditions de paiement"><input name="payment_terms" maxLength={300} defaultValue={org?.payment_terms ?? ""} className={field} /></Field>
            <Field label="Politique de sécurité (affichée à vos clients)">
              <textarea
                name="security_policy"
                rows={3}
                maxLength={600}
                defaultValue={org?.security_policy ?? ""}
                placeholder="Ex. Nous ne changeons jamais nos coordonnées bancaires par simple mail."
                className={field}
              />
            </Field>
          </ActionForm>
        ) : (
          <p className="text-sm text-slate-500">Seuls les administrateurs peuvent modifier la page.</p>
        )}
      </section>
      <section>
        <p className="mb-2 text-sm font-medium text-slate-500">Aperçu : ce que voient vos partenaires</p>
        {profile && <ProfileView p={profile} />}
      </section>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="mb-1.5 block font-medium text-slate-700">{label}</span>
      {children}
    </label>
  );
}
