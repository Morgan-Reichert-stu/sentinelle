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
import { equipClient, requestApproval } from "./actions";
import { IbanInput } from "@/components/forms/smart-inputs";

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
  const { data: me } = await createAdminClient().from("organizations").select("partner_status, partner_registration").eq("id", session.organization.id).single();
  const approved = me?.partner_status === "approved";
  const { clients, links, totals } = await portfolio(session.organization.id);
  const active = clients.filter((c) => c.status === "active" && c.org);
  const isBank = kind === "bank";

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-6 py-6 xl:px-8">
      <PageHeader title={K.clients} description={K.pitch} />

      {/* Agrément */}
      <section className={cn("flex flex-wrap items-center gap-4 rounded-2xl border p-5", approved ? "border-emerald-200 bg-emerald-50/50" : "border-amber-200 bg-amber-50/50")}>
        <span className={cn("rounded-2xl p-3", approved ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700")}>
          {approved ? <BadgeCheck className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{approved ? `Partenaire agréé · ${K.label}` : "Faites vérifier votre habilitation"}</p>
          <p className="text-sm text-slate-600">
            {approved
              ? `${K.registry} n° ${me?.partner_registration}. Vous pouvez équiper vos clients et attester ${K.attests}.`
              : `Seuls les partenaires agréés peuvent équiper des clients : nous vérifions votre inscription auprès de : ${K.registry}.`}
          </p>
        </div>
        {!approved && (
          <ActionForm action={requestApproval} submit="Vérifier mon habilitation" className="flex items-end gap-2 space-y-0">
            <input name="registration" required placeholder={K.registryHint} className={cn(input, "w-64")} />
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
        <section className="rounded-2xl border bg-card p-5">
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
                    <LevelBadge level={c.org.level} />
                    <span className="w-20 text-right text-sm tabular-nums" title="Score de résilience">
                      <span className="font-semibold">{c.stats.score}</span><span className="text-slate-400">/100</span>
                    </span>
                    <span className={cn("w-28 text-right text-xs", c.stats.critical ? "font-semibold text-red-700" : "text-slate-500")}>
                      {c.stats.open ? `${c.stats.open} alerte${c.stats.open > 1 ? "s" : ""}${c.stats.critical ? ` · ${c.stats.critical} grave${c.stats.critical > 1 ? "s" : ""}` : ""}` : "Aucune alerte"}
                    </span>
                  </>
                ) : (
                  <Badge tone={c.status === "declined" ? "red" : "amber"}>
                    <Clock className="h-3 w-3" /> {c.status === "invited" ? "Invitation envoyée" : c.status === "pending" ? "En attente d'accord" : "Refusé"}
                  </Badge>
                )}
              </li>
            ))}
            {!clients.length && <li className="py-6 text-center text-sm text-slate-500">Aucun client pour l&apos;instant : équipez le premier ci-contre.</li>}
          </ul>
        </section>

        <div className="space-y-6">
          {/* Réseau */}
          <section className="rounded-2xl border bg-card p-5">
            <h2 className="mb-1 flex items-center gap-2 font-semibold"><Network className="h-4 w-4 text-slate-400" /> Le réseau entre vos clients</h2>
            <p className="mb-2 text-sm text-slate-500">
              {links.length
                ? `${links.length} relation${links.length > 1 ? "s" : ""} client ↔ fournisseur déjà protégée${links.length > 1 ? "s" : ""} : quand l'un est usurpé, l'autre est prévenu.`
                : "Équipez des clients qui travaillent ensemble : ils se protègent mutuellement."}
            </p>
            {active.length > 0 && <NetworkGraph nodes={active.map((c) => ({ id: c.org!.id, name: c.org!.name, level: c.org!.level }))} links={links} />}
          </section>

          {/* Équiper */}
          <section className="rounded-2xl border border-brand-200 bg-brand-50/30 p-5">
            <h2 className="mb-1 flex items-center gap-2 font-semibold">
              {isBank ? <Landmark className="h-4 w-4 text-brand-600" /> : <UserPlus className="h-4 w-4 text-brand-600" />}
              {isBank ? "Certifier à l'ouverture d'un compte pro" : "Équiper un client"}
            </h2>
            <p className="mb-4 text-sm text-slate-500">
              {isBank
                ? "Vous avez déjà vérifié l'entreprise, son dirigeant et l'IBAN : avec l'accord du client, il démarre certifié."
                : "Le client reçoit une invitation ; rien n'est partagé avant son accord."}
            </p>
            {approved ? (
              <ActionForm action={equipClient} submit={isBank ? "Certifier et inviter" : "Inviter le client"}>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="text-sm"><span className="mb-1 block font-medium text-slate-700">SIREN</span><input name="siren" required inputMode="numeric" placeholder="123 456 789" className={cn(input, "font-mono")} /></label>
                  <label className="text-sm"><span className="mb-1 block font-medium text-slate-700">Mail du dirigeant</span><input name="email" type="email" placeholder="prenom@entreprise.fr" className={input} /></label>
                  {isBank && (
                    <>
                      <label className="text-sm"><span className="mb-1 block font-medium text-slate-700">IBAN du compte ouvert</span><IbanInput name="iban" placeholder="FR76 …" className={cn(input, "w-full")} /></label>
                      <label className="text-sm"><span className="mb-1 block font-medium text-slate-700">Nom de la banque</span><input name="bankName" defaultValue={session.organization.name} className={input} /></label>
                    </>
                  )}
                </div>
                <label className="flex items-start gap-2 rounded-xl bg-white p-3 text-sm text-slate-600 ring-1 ring-slate-200">
                  <input type="checkbox" name="attest" defaultChecked={isBank} className="mt-0.5 accent-brand-600" />
                  <span>J&apos;atteste avoir vérifié {K.attests}. Cette attestation engage {session.organization.name} et sera visible sur la fiche du client.</span>
                </label>
              </ActionForm>
            ) : (
              <p className="text-sm text-slate-500">Disponible dès que votre habilitation est vérifiée.</p>
            )}
          </section>
        </div>
      </div>

      <p className="text-xs text-slate-400">
        Les clients peuvent retirer votre accès à tout moment depuis « Mon entreprise ». <Link href="/settings" className="text-brand-700 hover:underline">Réglages</Link>
      </p>
    </div>
  );
}

function Kpi({ icon: Icon, label, value, hint, tone = "blue" }: { icon: typeof Briefcase; label: string; value: number | string; hint: string; tone?: "blue" | "green" | "red" | "slate" }) {
  const tones = { blue: "bg-brand-50 text-brand-600", green: "bg-emerald-50 text-emerald-600", red: "bg-red-50 text-red-600", slate: "bg-slate-100 text-slate-500" };
  return (
    <div className="flex flex-col rounded-2xl border bg-card p-4">
      <span className={cn("w-fit rounded-xl p-2", tones[tone])}><Icon className="h-4 w-4" /></span>
      <p className="mt-3 text-2xl font-semibold tabular-nums">{value}</p>
      <p className="text-sm font-medium text-slate-700">{label}</p>
      <p className="text-xs text-slate-400">{hint}</p>
    </div>
  );
}
