import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, Check, Clock, Network, ShieldCheck, XCircle } from "lucide-react";
import { invitationByToken, markInvitationOpened } from "@/core/network/invitations";
import { createClient } from "@/lib/supabase/server";
import { Logo } from "@/components/logo";
import { LevelBadge } from "@/components/network/level-badge";
import { acceptInvitationAsCurrentOrg } from "@/app/(app)/reseau/actions";
import { maskSensitive } from "@/lib/mask-message";

export const metadata: Metadata = { title: "Invitation au Réseau Sentinelle", robots: { index: false, follow: false }, referrer: "no-referrer" };

/** Page publique d'invitation (accessible sans compte). */
const REFUSALS: Record<string, string> = {
  siren: "Cette invitation est destinée à une autre entreprise : le SIREN de votre espace ne correspond pas. Demandez à votre partenaire de vérifier la fiche qu'il a créée.",
  registre: "Vérifiez d'abord votre entreprise au registre (Mon entreprise > Certification), puis rouvrez cette invitation.",
  invalide: "Cette invitation n'a pas pu être acceptée. Demandez à votre partenaire de vous en renvoyer une.",
};

export default async function JoinPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ refus?: string }> }) {
  const { token } = await params;
  const { refus } = await searchParams;
  const refusal = refus ? REFUSALS[refus] ?? null : null;
  const inv = await invitationByToken(token);
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  let currentOrg: { name: string } | null = null;
  if (user) {
    const { data } = await supabase.from("organization_members").select("organizations(name)").eq("user_id", user.id).limit(1).maybeSingle();
    currentOrg = (data?.organizations as { name: string } | null) ?? null;
  }
  if (inv && !inv.expired && !inv.joined) await markInvitationOpened(inv.id);

  return (
    <div className="min-h-screen bg-brand-50 px-6 py-10">
      <div className="mx-auto max-w-3xl">
        <Logo className="mb-10" />
        {!inv || inv.expired || inv.joined ? (
          <div className="rounded-xl bg-white p-8 text-center">
            <XCircle className="mx-auto mb-3 h-10 w-10 text-slate-400" />
            <h1 className="text-xl font-semibold">{inv?.joined ? "Invitation déjà utilisée" : "Invitation invalide ou expirée"}</h1>
            <p className="mt-2 text-sm text-slate-500">Demandez à votre partenaire de vous renvoyer une invitation.</p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl bg-white">
            <div className="bg-brand-600 p-8 text-white">
              <p className="flex items-center gap-2 text-sm text-brand-100"><Network className="h-4 w-4" /> Réseau Sentinelle</p>
              <h1 className="mt-3 text-2xl font-semibold leading-snug">
                {inv.inviter?.name} invite {inv.company_name} à certifier ses coordonnées
              </h1>
              {inv.inviter && <div className="mt-3"><LevelBadge level={inv.inviter.certification_level} className="bg-white/15 text-white ring-white/30" /></div>}
              {inv.message && (
                // Texte libre de l'inviteur : signalé comme non vérifié, IBAN / liens / numéros masqués
                <div className="mt-5 rounded-xl bg-white/10 p-4">
                  <p className="text-xs font-medium text-brand-100">Message écrit par {inv.inviter?.name ?? "l'entreprise qui vous invite"}, non vérifié par Sentinelle</p>
                  <p className="mt-1.5 whitespace-pre-line break-words text-sm italic">« {maskSensitive(inv.message)} »</p>
                </div>
              )}
            </div>

            <div className="grid gap-8 p-8 md:grid-cols-2">
              <div>
                <h2 className="font-semibold">Pourquoi rejoindre le réseau ?</h2>
                <ul className="mt-3 space-y-3 text-sm text-slate-600">
                  {[
                    "Plus personne ne peut se faire passer pour vous auprès de vos clients : vos vrais domaines et IBAN sont certifiés.",
                    "Changez de RIB une seule fois, de façon sécurisée : tous vos clients sont prévenus.",
                    "Soyez alerté si quelqu'un usurpe votre identité.",
                    "Gratuit pour votre entreprise.",
                  ].map((t) => (
                    <li key={t} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />{t}</li>
                  ))}
                </ul>
                <p className="mt-5 flex items-center gap-2 text-xs text-slate-400"><Clock className="h-3.5 w-3.5" /> Environ 10 minutes · expire le {new Date(inv.expires_at).toLocaleDateString("fr-FR")}</p>
              </div>
              <div className="rounded-xl bg-surface-2/60 p-5">
                <h2 className="font-semibold">Les étapes</h2>
                <ol className="mt-3 space-y-2 text-sm text-slate-600">
                  {["Être inscrit par votre banque, votre cabinet ou votre assureur", "Activer votre espace (code reçu par mail)", "Certifier votre domaine de messagerie", "Ajouter vos contacts de confiance"].map((t, i) => (
                    <li key={t} className="flex items-center gap-3">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-xs font-semibold text-brand-700 ring-1 ring-brand-200">{i + 1}</span>
                      {t}
                    </li>
                  ))}
                </ol>
                <div className="mt-6 space-y-2">
                  {refusal && (
                    <p role="alert" className="rounded-md bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">{refusal}</p>
                  )}
                  {user && currentOrg ? (
                    <form action={acceptInvitationAsCurrentOrg}>
                      <input type="hidden" name="token" value={token} />
                      <button className="flex w-full items-center justify-center gap-2 rounded-md bg-brand-600 px-5 py-3 text-sm font-semibold text-white hover:bg-brand-700">
                        <BadgeCheck className="h-4 w-4" /> Accepter au nom de {currentOrg.name}
                      </button>
                    </form>
                  ) : (
                    <>
                      <Link href={`/signup?invite=${token}`} className="flex w-full items-center justify-center gap-2 rounded-md bg-brand-600 px-5 py-3 text-sm font-semibold text-white hover:bg-brand-700">
                        <ShieldCheck className="h-4 w-4" /> Mon entreprise veut être protégée
                      </Link>
                      <Link href={`/login?next=/rejoindre/${token}`} className="block text-center text-sm text-brand-700 hover:underline">
                        J&apos;ai déjà un compte Sentinelle
                      </Link>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
        <p className="mt-6 text-center text-xs text-slate-400">
          Sentinelle ne vous demandera jamais vos identifiants bancaires. En cas de doute sur cette invitation, contactez directement {inv?.inviter?.name ?? "votre partenaire"}.
        </p>
      </div>
    </div>
  );
}
