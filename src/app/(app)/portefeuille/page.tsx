import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertTriangle, BadgeCheck, Briefcase, Clock, Landmark, Lock, Network, ShieldCheck, UserPlus } from "lucide-react";
import { getSession } from "@/core/auth/session";
import { isPartnerKind, PARTNER_KINDS, portfolio } from "@/core/partners/portfolio";
import { createAdminClient } from "@/lib/supabase/admin";
import { Avatar, Badge, PageHeader, cn } from "@/components/ui";
import { ActionForm } from "@/components/network/action-form";
import { LevelBadge } from "@/components/network/level-badge";
import { NetworkGraph } from "@/components/partners/network-graph";
import { equipClient, resendInvite, submitRegistration } from "./actions";
import { IbanInput } from "@/components/forms/smart-inputs";
import { ClientSiren } from "./client-siren";
import { FecSeedField } from "./fec-seed";

export const metadata: Metadata = { title: "Portefeuille" };

const input = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm";

/**
 * ESPACE PARTENAIRE (cabinet, assureur, banque) : le portefeuille de clients,
 * leur niveau de protection (agrégé, avec leur accord), le réseau entre eux.
 */
export default async function PortfolioPage() {
  const session = await getSession();
  const kind = session.organization.kind;
  if (!isPartnerKind(kind)) redirect("/");
  const K = PARTNER_KINDS[kind];
  const { data: me } = await createAdminClient().from("organizations").select("partner_status, partner_registration, partner_review_note").eq("id", session.organization.id).single();
  const status = me?.partner_status ?? "none";
  const approved = status === "approved";
  const { clients, links, totals } = await portfolio(session.organization.id);
  const active = clients.filter((c) => c.status === "active" && c.org);
  const isBank = kind === "bank";

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-6 py-6 xl:px-8">
      <PageHeader title={K.clients} description={K.pitch} />

      {/* Agrément : vérifié à la main par l'équipe Sentinelle */}
      <section className={cn("flex flex-wrap items-start gap-4 rounded-xl border p-5", approved ? "border-emerald-200 bg-emerald-50/50" : status === "rejected" ? "border-red-200 bg-red-50/50" : "border-amber-200 bg-amber-50/50")}>
        <span className={cn("rounded-xl p-3", approved ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700")}>
          {approved ? <BadgeCheck className="h-5 w-5" /> : status === "pending" ? <Clock className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">
            {approved ? `Partenaire agréé · ${K.label}` : status === "pending" ? "En cours de vérification par l'équipe Sentinelle" : status === "info_requested" ? "L'équipe Sentinelle a besoin d'une précision" : status === "rejected" ? "Demande de partenariat refusée" : "Faites vérifier votre habilitation"}
          </p>
          <p className="text-sm text-slate-600">
            {approved
              ? `${K.registry} n° ${me?.partner_registration}. Vous pouvez inscrire vos clients et attester ${K.attests}.`
              : status === "pending"
                ? `Nous vérifions votre numéro (${K.registry} n° ${me?.partner_registration ?? "—"}) sur le registre officiel. Vous recevrez un mail dès que c'est fait. Aucun client ne peut être inscrit avant.`
                : status === "rejected"
                  ? "Répondez au mail reçu si vous pensez qu'il s'agit d'une erreur."
                  : `Seuls les partenaires agréés peuvent inscrire des entreprises : nous vérifions votre inscription auprès de : ${K.registry}.`}
          </p>
          {me?.partner_review_note && !approved && status !== "pending" && (
            <p className="mt-2 whitespace-pre-line rounded-lg bg-white p-3 text-sm text-slate-700 ring-1 ring-slate-200">{me.partner_review_note}</p>
          )}
        </div>
        {(status === "none" || status === "info_requested") && (
          <ActionForm action={submitRegistration} submit={status === "info_requested" ? "Répondre" : "Envoyer mon numéro"} className="w-full space-y-2 sm:w-auto">
            <input name="registration" required defaultValue={me?.partner_registration ?? ""} placeholder={K.registryHint} aria-label={K.registryHint} className={cn(input, "sm:w-72")} />
            {status === "info_requested" && <textarea name="reply" maxLength={600} rows={2} placeholder="Votre réponse" aria-label="Votre réponse à l'équipe Sentinelle" className={cn(input, "sm:w-72")} />}
          </ActionForm>
        )}
      </section>

      {/* Chiffres clés */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Kpi icon={Briefcase} label="Clients équipés" value={totals.active} hint={`${totals.waiting} en attente d'accord`} />
        <Kpi icon={ShieldCheck} label="Clients certifiés" value={totals.certified} hint="Niveau 2 ou plus" tone="green" />
        <Kpi icon={AlertTriangle} label="Alertes ouvertes" value={totals.openAlerts} hint={`${totals.critical} graves`} tone={totals.critical ? "red" : "slate"} />
        <Kpi icon={Network} label="Liens entre vos clients" value={links.length} hint="Relations client ↔ fournisseur" />
        <Kpi icon={BadgeCheck} label="Résilience moyenne" value={`${totals.avgScore}/100`} hint="Score de vos clients" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.25fr_1fr]">
        {/* Clients */}
        <section className="rounded-xl border bg-card p-5">
          <h2 className="mb-1 font-semibold">Votre portefeuille</h2>
          <p className="mb-4 text-sm text-slate-500">Vous voyez le niveau de protection de vos clients, jamais leurs mails, leurs IBAN ni le détail de leurs alertes.</p>
          <ul className="divide-y divide-slate-100">
            {clients.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center gap-3 py-3">
                <Avatar name={c.companyName} size="sm" />
                <div className="min-w-[11rem] flex-1">
                  <p className="text-sm font-semibold">{c.companyName}</p>
                  <p className="text-xs text-slate-500">
                    SIREN {c.siren?.replace(/(\d{3})(\d{3})(\d{3})/, "$1 $2 $3") ?? "—"}
                    {c.attested && (isBank ? " · attesté à l'ouverture du compte" : " · identité attestée")}
                  </p>
                </div>
                {c.status === "active" && c.org && c.stats ? (
                  <>
                    <Badge tone="green">Actif</Badge>
                    <LevelBadge level={c.org.level} />
                    <span className="w-20 text-right text-sm tabular-nums" title="Score de résilience">
                      <span className="font-semibold">{c.stats.score}</span><span className="text-slate-400">/100</span>
                    </span>
                    <span className={cn("w-28 text-right text-xs", c.stats.critical ? "font-semibold text-red-700" : "text-slate-500")}>
                      {c.stats.open ? `${c.stats.open} alerte${c.stats.open > 1 ? "s" : ""}${c.stats.critical ? ` · ${c.stats.critical} grave${c.stats.critical > 1 ? "s" : ""}` : ""}` : "Aucune alerte"}
                    </span>
                  </>
                ) : (
                  <>
                    <Badge tone={c.status === "declined" || c.expired ? "red" : "amber"}>
                      <Clock className="h-3 w-3" /> {c.status === "invited" ? (c.expired ? "Invitation expirée" : "Invité · pas encore activé") : c.status === "pending" ? "En attente d'accord" : "Refusé"}
                    </Badge>
                    {c.status === "invited" && approved && (
                      <ActionForm action={resendInvite} submit="Renvoyer" hidden={{ id: c.id }} className="space-y-1" submitClassName="bg-white px-3 py-1 text-xs text-brand-700 ring-1 ring-brand-200 hover:bg-brand-50" />
                    )}
                  </>
                )}
              </li>
            ))}
            {!clients.length && <li className="py-6 text-center text-sm text-slate-500">{approved ? "Aucun client pour l'instant : inscrivez le premier ci-contre." : "Vos clients apparaîtront ici une fois votre habilitation vérifiée."}</li>}
          </ul>
        </section>

        <div className="space-y-6">
          {/* Réseau */}
          <section className="rounded-xl border bg-card p-5">
            <h2 className="mb-1 flex items-center gap-2 font-semibold"><Network className="h-4 w-4 text-slate-400" /> Le réseau entre vos clients</h2>
            <p className="mb-2 text-sm text-slate-500">
              {links.length
                ? `${links.length} relation${links.length > 1 ? "s" : ""} client ↔ fournisseur déjà protégée${links.length > 1 ? "s" : ""} : quand l'un est usurpé, l'autre est prévenu.`
                : "Équipez des clients qui travaillent ensemble : ils se protègent mutuellement."}
            </p>
            {active.length > 0 && <NetworkGraph nodes={active.map((c) => ({ id: c.org!.id, name: c.org!.name, level: c.org!.level }))} links={links} />}
          </section>

          {/* Équiper */}
          <section className="rounded-xl border border-brand-200 bg-brand-50/30 p-5">
            <h2 className="mb-1 flex items-center gap-2 font-semibold">
              {isBank ? <Landmark className="h-4 w-4 text-brand-600" /> : <UserPlus className="h-4 w-4 text-brand-600" />}
              {isBank ? "Certifier à l'ouverture d'un compte pro" : "Inscrire un client"}
            </h2>
            <p className="mb-4 text-sm text-slate-500">
              {isBank
                ? "Vous avez déjà vérifié l'entreprise, son dirigeant et l'IBAN : le client reçoit un lien et démarre certifié."
                : "Le client reçoit un lien par mail : un clic, il confirme, il est protégé et démarre certifié. Rien ne vous est partagé avant son accord."}
            </p>
            {approved ? (
              <ActionForm action={equipClient} submit={isBank ? "Certifier et inviter" : "Inscrire et inviter"}>
                <div className="grid gap-3 sm:grid-cols-2">
                  <ClientSiren className={input} />
                  <label className="text-sm"><span className="mb-1 block font-medium text-slate-700">Adresse professionnelle du dirigeant</span><input name="email" type="email" required placeholder="prenom@entreprise.fr" className={input} /></label>
                </div>
                <fieldset className="space-y-2 rounded-xl bg-white p-3 text-sm text-slate-700 ring-1 ring-slate-200">
                  <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-slate-500">Ce que {session.organization.name} atteste</legend>
                  <label className="flex items-start gap-2"><input type="checkbox" name="attestDirector" required className="mt-0.5 accent-brand-600" /><span>Identité du dirigeant vérifiée</span></label>
                  <label className="flex items-start gap-2"><input type="checkbox" name="attestClient" required className="mt-0.5 accent-brand-600" /><span>L&apos;entreprise est notre cliente</span></label>
                  {isBank && (
                    <>
                      <label className="flex items-start gap-2"><input type="checkbox" name="attestIban" className="mt-0.5 accent-brand-600" /><span>IBAN du compte professionnel ouvert chez nous</span></label>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <label className="text-sm"><span className="mb-1 block font-medium text-slate-700">IBAN du compte professionnel</span><IbanInput name="iban" placeholder="FR76 …" className={cn(input, "w-full")} /></label>
                        <label className="text-sm"><span className="mb-1 block font-medium text-slate-700">Nom de la banque</span><input name="bankName" defaultValue={session.organization.name} className={input} /></label>
                      </div>
                    </>
                  )}
                  <p className="text-xs text-slate-500">Cette attestation engage {session.organization.name}. Elle remplace les preuves d&apos;identité du client et figure sur sa certification.</p>
                </fieldset>
                <FecSeedField />
              </ActionForm>
            ) : (
              <p className="text-sm text-slate-500">Disponible dès que votre habilitation est vérifiée.</p>
            )}
          </section>
        </div>
      </div>

      <p className="text-xs text-slate-400">
        Les clients peuvent retirer votre accès à tout moment depuis « Mon entreprise ». <Link href="/settings" className="text-brand-700 hover:underline">Réglages</Link> ·{" "}
        <Link href="/support" className="text-brand-700 hover:underline">Aide et support</Link>
      </p>
    </div>
  );
}

function Kpi({ icon: Icon, label, value, hint, tone = "blue" }: { icon: typeof Briefcase; label: string; value: number | string; hint: string; tone?: "blue" | "green" | "red" | "slate" }) {
  const tones = { blue: "bg-brand-50 text-brand-600", green: "bg-emerald-50 text-emerald-600", red: "bg-red-50 text-red-600", slate: "bg-slate-100 text-slate-500" };
  return (
    <div className="flex flex-col rounded-xl border bg-card p-4">
      <span className={cn("w-fit rounded-xl p-2", tones[tone])}><Icon className="h-4 w-4" /></span>
      <p className="mt-3 text-2xl font-semibold tabular-nums">{value}</p>
      <p className="text-sm font-medium text-slate-700">{label}</p>
      <p className="text-xs text-slate-400">{hint}</p>
    </div>
  );
}
