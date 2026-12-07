import type { Metadata } from "next";
import Link from "next/link";
import { Laptop, LogOut, ShieldAlert, ShieldCheck, Smartphone } from "lucide-react";
import { PageHeader, cn } from "@/components/ui";
import { getSession } from "@/core/auth/session";
import { listDevices } from "@/core/security/devices";
import { STRONG_AUTH_ROLES } from "@/core/security/strong-auth";
import { env } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { removeTotp, revokeDeviceAction, signOutEverywhere } from "./actions";
import { TotpSetup } from "./totp-setup";

export const metadata: Metadata = { title: "Sécurité du compte" };

const ago = (d: string) => {
  const m = Math.round((Date.now() - new Date(d).getTime()) / 60_000);
  return m < 2 ? "à l'instant" : m < 60 ? `il y a ${m} min` : m < 1440 ? `il y a ${Math.round(m / 60)} h` : `le ${new Date(d).toLocaleDateString("fr-FR")}`;
};

/** Sécurité du compte : double authentification, téléphone de confiance, appareils connectés. */
export default async function SecurityPage({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur } = await searchParams;
  const session = await getSession();
  const supabase = await createClient();
  const [{ data: factors }, { data: aal }, devices, { data: me }] = await Promise.all([
    supabase.auth.mfa.listFactors(),
    supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
    listDevices(session.userId),
    createAdminClient().from("organization_members").select("phone_verified_at, phone_method").eq("id", session.member.id).single(),
  ]);
  const totp = factors?.totp?.[0] ?? null;
  const required = !env.DEMO_MODE && STRONG_AUTH_ROLES.includes(session.member.role);
  const phone = devices.find((d) => d.trusted_phone);

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-6 py-6 xl:px-8">
      <PageHeader title="Sécurité du compte" description="Ce qui protège votre accès, et donc les paiements de votre entreprise." />

      {/* Double authentification */}
      <section className="rounded-xl border border-slate-200 p-5">
        <div className="flex items-start gap-3">
          {totp ? <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" /> : <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />}
          <div className="min-w-0 flex-1">
            <h2 className="font-semibold text-slate-900">Double authentification</h2>
            <p className="mt-0.5 text-sm text-slate-600">
              {totp
                ? `Activée le ${new Date(totp.created_at).toLocaleDateString("fr-FR")}. Chaque connexion demande le code de votre application.`
                : "Un code de votre téléphone en plus du mail : même si quelqu'un vole votre code de connexion, il ne peut pas entrer."}
            </p>
            {!totp && required && <p className="mt-2 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">Obligatoire pour votre rôle : sans elle, publier un RIB, déclarer un IBAN ou créer une clé d&apos;API est bloqué.</p>}
            {erreur === "aal2" && <p className="mt-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">Pour la désactiver, reconnectez-vous d&apos;abord avec le code de votre application.</p>}
            {totp ? (
              <form action={removeTotp} className="mt-3">
                <input type="hidden" name="factorId" value={totp.id} />
                <button className="text-sm text-red-700 hover:underline" disabled={aal?.currentLevel !== "aal2"}>Désactiver la double authentification</button>
              </form>
            ) : (
              <TotpSetup />
            )}
          </div>
        </div>
      </section>

      {/* Téléphone de confiance */}
      <section className="rounded-xl border border-slate-200 p-5">
        <div className="flex items-start gap-3">
          <Smartphone className={cn("mt-0.5 h-5 w-5 shrink-0", phone || me?.phone_verified_at ? "text-emerald-600" : "text-slate-400")} />
          <div className="flex-1">
            <h2 className="font-semibold text-slate-900">Téléphone de confiance</h2>
            <p className="mt-0.5 text-sm text-slate-600">
              {phone ? `${phone.label}, associé par QR code. C'est lui qui valide les actions sensibles (code à 2 chiffres).` : me?.phone_verified_at ? "Numéro vérifié par SMS." : "Aucun téléphone associé : les actions sensibles ne peuvent pas être validées."}
            </p>
            <Link href="/inscription/verification" className="mt-2 inline-block text-sm font-medium text-brand-700 hover:underline">{phone ? "Changer de téléphone" : "Associer mon téléphone"}</Link>
          </div>
        </div>
      </section>

      {/* Appareils */}
      <section className="rounded-xl border border-slate-200 p-5">
        <h2 className="font-semibold text-slate-900">Appareils connectés</h2>
        <p className="mt-0.5 text-sm text-slate-600">Un mail vous prévient à chaque nouvel appareil. Vous ne reconnaissez pas une ligne ? Déconnectez-la.</p>
        <ul className="mt-4 divide-y divide-slate-100">
          {devices.map((d) => (
            <li key={d.id} className="flex items-center gap-3 py-3">
              {/iPhone|Android|iPad/.test(d.label) ? <Smartphone className="h-4 w-4 shrink-0 text-slate-400" /> : <Laptop className="h-4 w-4 shrink-0 text-slate-400" />}
              <div className="min-w-0 flex-1 text-sm">
                <p className="font-medium text-slate-900">
                  {d.label}
                  {d.current && <span className="ml-2 rounded bg-emerald-50 px-1.5 py-0.5 text-xs font-medium text-emerald-700">Cet appareil</span>}
                  {d.trusted_phone && <span className="ml-2 rounded bg-brand-50 px-1.5 py-0.5 text-xs font-medium text-brand-700">Téléphone de confiance</span>}
                </p>
                <p className="text-slate-500">Dernière activité {ago(d.last_seen_at)}{d.ip_prefix ? ` · réseau ${d.ip_prefix}` : ""}</p>
              </div>
              {!d.current && (
                <form action={revokeDeviceAction}>
                  <input type="hidden" name="id" value={d.id} />
                  <button className="text-sm text-red-700 hover:underline">Déconnecter</button>
                </form>
              )}
            </li>
          ))}
          {devices.length === 0 && <li className="py-3 text-sm text-slate-500">Aucun appareil enregistré pour l&apos;instant (il le sera à la prochaine connexion).</li>}
        </ul>
        <form action={signOutEverywhere} className="mt-4 border-t border-slate-100 pt-4">
          <button className="inline-flex items-center gap-2 text-sm font-medium text-red-700 hover:underline"><LogOut className="h-4 w-4" /> Déconnecter tous les appareils, y compris celui-ci</button>
          <p className="mt-1 text-xs text-slate-500">À faire si vous pensez qu&apos;un code a été volé. Les accès en cours s&apos;arrêtent au plus tard dans l&apos;heure.</p>
        </form>
      </section>
    </div>
  );
}
