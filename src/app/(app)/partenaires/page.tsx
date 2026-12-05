import type { Metadata } from "next";
import Link from "next/link";
import { Receipt, Scale, AlertTriangle, ArrowRight, BadgeCheck, Building2, CheckCircle2, Clock, Globe, Landmark, Mail, MapPin, Network, Phone, Plus, Send, ShieldCheck, UserPlus } from "lucide-react";
import { getSession } from "@/core/auth/session";
import { can } from "@/core/auth/permissions";
import { LEVELS } from "@/core/network/levels";
import { partnerNetworkStatus, type NetworkStatus } from "@/core/network/partner-status";
import { ActionForm } from "@/components/network/action-form";
import { LevelBadge } from "@/components/network/level-badge";
import { invitePartner } from "@/app/(app)/reseau/actions";
import { createClient } from "@/lib/supabase/server";
import { eur, shortDate, smartTime } from "@/lib/format";
import { formatIban, ibanCountry } from "@/lib/iban";
import { Avatar, Badge, cn } from "@/components/ui";
import { checkVat } from "@/core/lookups/vat";
import { legalStatus } from "@/core/lookups/legal-notices";
import { simSwapCheck } from "@/core/lookups/sim-swap";
import { verifyUrssaf } from "./actions";

export const metadata: Metadata = { title: "Partenaires" };

const TABS = [
  { id: "all", label: "Tous" },
  { id: "supplier", label: "Fournisseurs" },
  { id: "customer", label: "Clients" },
] as const;

/** Filtres « réseau » : qui est certifié, qui inviter, qui a déjà été invité. */
const NETWORK_FILTERS = [
  { id: "all", label: "Tous" },
  { id: "member", label: "Certifiés" },
  { id: "invite", label: "À inviter" },
  { id: "invited", label: "Invitations en cours" },
] as const;
const matchesNetwork = (s: NetworkStatus | undefined, n: string) =>
  n === "all" || (n === "member" && s?.state === "member") || (n === "invited" && s?.state === "invited") || (n === "invite" && (!s || s.state === "none"));

const KIND_LABEL: Record<string, string> = { supplier: "Fournisseur", customer: "Client", partner: "Partenaire", other: "Autre" };

const VERIFICATION: Record<string, { label: string; tone: "green" | "amber" | "red" | "slate" }> = {
  callback_ok: { label: "Vérifié par contre-appel", tone: "green" },
  imported: { label: "Importé", tone: "slate" },
  unverified: { label: "Non vérifié", tone: "amber" },
  callback_failed: { label: "Contre-appel échoué", tone: "red" },
};

export default async function ContactsPage({ searchParams }: { searchParams: Promise<{ id?: string; k?: string; n?: string; invite?: string }> }) {
  const { id, k = "all", n = "all", invite } = await searchParams;
  const session = await getSession();
  const supabase = await createClient();
  const org = session.organization.id;

  const [{ data: cps }, { data: contacts }, { data: banks }, network] = await Promise.all([
    supabase.from("counterparties").select("*").eq("organization_id", org).order("name"),
    supabase.from("contacts").select("*").eq("organization_id", org),
    supabase.from("bank_accounts").select("*").eq("organization_id", org).order("created_at", { ascending: false }),
    partnerNetworkStatus(org),
  ]);
  const canInvite = can(session.member.role, "network.invite");
  const qs = (extra: Record<string, string | undefined>) => {
    const p = new URLSearchParams({ k, n, ...Object.fromEntries(Object.entries(extra).filter(([, v]) => v)) as Record<string, string> });
    return `/partenaires?${p}`;
  };
  const all = cps ?? [];
  const byKind = all.filter((c) => k === "all" || c.kind === k);
  const list = byKind.filter((c) => matchesNetwork(network.status.get(c.id), n));
  const { certified, total } = network.coverage;
  const selected = all.find((c) => c.id === id) ?? null;
  const unverifiedBy = new Set((banks ?? []).filter((b) => b.is_active && b.verification === "unverified").map((b) => b.counterparty_id));

  let detail = null;
  if (selected) {
    const [{ data: txs }, { data: invoices }] = await Promise.all([
      supabase.from("bank_transactions").select("*").eq("counterparty_id", selected.id).order("booking_date", { ascending: false }).limit(8),
      supabase.from("invoices").select("id, number, external_number, status, total_ttc, issue_date, direction").eq("counterparty_id", selected.id).order("issue_date", { ascending: false }).limit(6),
    ]);
    const [{ data: volume }, vat, legal] = await Promise.all([
      supabase.from("bank_transactions").select("amount").eq("counterparty_id", selected.id),
      selected.siren ? checkVat(selected.siren) : Promise.resolve(null),
      legalStatus(selected.siren),
    ]);
    const mine = (contacts ?? []).filter((c) => c.counterparty_id === selected.id);
    const sims = new Map(await Promise.all(mine.map(async (c) => [c.id, await simSwapCheck(c.phone)] as const)));
    detail = {
      sims,
      contacts: mine,
      banks: (banks ?? []).filter((b) => b.counterparty_id === selected.id),
      txs: txs ?? [],
      invoices: invoices ?? [],
      total: (volume ?? []).reduce((s, t) => s + Math.abs(Number(t.amount)), 0),
      count: volume?.length ?? 0,
      vat,
      legal,
    };
  }

  return (
    <div className="flex min-h-full md:h-full md:min-h-0">
      <section className={cn("flex w-full flex-col border-slate-100 md:min-h-0 md:w-[340px] md:shrink-0 md:border-r xl:w-[380px]", selected && "hidden md:flex")}>
        <div className="flex items-center justify-between px-5 pb-3 pt-5">
          <h1 className="text-2xl font-semibold">Partenaires</h1>
          <Link href="/annuaire" className="inline-flex items-center gap-2 rounded-2xl bg-brand-100 px-4 py-2.5 text-sm font-semibold text-brand-900 hover:shadow-soft">
            <UserPlus className="h-4 w-4" /> Ajouter
          </Link>
        </div>
        <nav className="flex gap-1 border-b border-slate-100 px-3">
          {TABS.map((t) => (
            <Link
              key={t.id}
              href={`/partenaires?k=${t.id}&n=${n}`}
              className={cn(
                "border-b-[3px] px-3 py-2.5 text-[13px] font-medium",
                k === t.id ? "border-brand-600 text-brand-700" : "border-transparent text-slate-500 hover:bg-surface-2",
              )}
            >
              {t.label} <span className="ml-1 text-xs text-slate-400">{all.filter((c) => t.id === "all" || c.kind === t.id).length}</span>
            </Link>
          ))}
        </nav>
        {/* Couverture : combien de fournisseurs sont certifiés */}
        {total > 0 && (
          <Link href={qs({ n: certified < total ? "invite" : "member", k: "supplier" })} className="mx-3 mt-3 block rounded-2xl bg-brand-50/70 px-4 py-3 transition hover:bg-brand-50">
            <p className="flex items-center gap-2 text-sm font-medium text-brand-900">
              <Network className="h-4 w-4 text-brand-600" />
              <span className="flex-1">{certified} fournisseur{certified > 1 ? "s" : ""} sur {total} certifié{certified > 1 ? "s" : ""}</span>
              <span className="tabular-nums text-xs text-brand-700">{Math.round((certified / total) * 100)} %</span>
            </p>
            <span className="mt-2 flex h-1.5 overflow-hidden rounded-full bg-white">
              <span className="rounded-full bg-brand-600" style={{ width: `${(certified / total) * 100}%` }} />
            </span>
            {certified < total && <p className="mt-1.5 text-xs text-brand-800">Invitez les autres : leurs mails et IBAN seront vérifiés automatiquement →</p>}
          </Link>
        )}
        <div className="flex flex-wrap gap-1.5 px-4 pb-1 pt-3">
          {NETWORK_FILTERS.map((f) => (
            <Link
              key={f.id}
              href={qs({ n: f.id })}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset transition",
                n === f.id ? "bg-brand-600 text-white ring-brand-600" : "text-slate-600 ring-slate-200 hover:bg-surface-2",
              )}
            >
              {f.label} <span className="opacity-70">{byKind.filter((c) => matchesNetwork(network.status.get(c.id), f.id)).length}</span>
            </Link>
          ))}
        </div>
        <ul className="py-1 md:min-h-0 md:flex-1 md:overflow-y-auto">
          {list.map((c) => {
            const main = (contacts ?? []).find((x) => x.counterparty_id === c.id);
            return (
              <li key={c.id}>
                <Link
                  href={qs({ id: c.id })}
                  className={cn("mx-2 flex items-center gap-3 rounded-full px-3 py-2.5 transition", c.id === id ? "bg-select" : "hover:bg-surface-2")}
                >
                  <Avatar name={c.name} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900">{c.name}</p>
                    <p className="truncate text-xs text-slate-500">{main ? `${main.full_name} · ${main.job_title ?? ""}` : KIND_LABEL[c.kind]}</p>
                  </div>
                  {unverifiedBy.has(c.id) && <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />}
                  <StatusDot status={network.status.get(c.id)} />
                </Link>
              </li>
            );
          })}
          {!list.length && <li className="px-5 py-6 text-center text-sm text-slate-500">Aucun partenaire dans ce filtre.</li>}
        </ul>
      </section>

      <section className={cn("min-w-0 flex-1 md:overflow-y-auto", !selected && "hidden md:block")}>
        {selected && detail ? (
          <div className="px-6 py-6 xl:px-10">
            <Link href={qs({})} className="mb-4 inline-block rounded-full px-3 py-1.5 text-sm text-slate-600 hover:bg-surface-2 md:hidden">← Retour</Link>

            <header className="flex flex-wrap items-center gap-5">
              <Avatar name={selected.name} size="lg" />
              <div className="flex-1">
                <h2 className="text-2xl font-normal text-slate-900">{selected.name}</h2>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-500">
                  <Badge tone={selected.kind === "supplier" ? "violet" : "teal"}>{KIND_LABEL[selected.kind]}</Badge>
                  {selected.trust_status === "trusted" && (
                    <span className="inline-flex items-center gap-1 text-emerald-700"><ShieldCheck className="h-4 w-4" /> Tiers de confiance</span>
                  )}
                  <span>· client depuis {new Date(selected.created_at).getFullYear()}</span>
                </div>
              </div>
            </header>

            <NetworkPanel
              status={network.status.get(selected.id)}
              name={selected.name}
              counterpartyId={selected.id}
              email={detail.contacts.find((c) => c.email)?.email ?? ""}
              orgName={session.organization.name}
              canInvite={canInvite}
              openInvite={invite === "1"}
              inviteHref={qs({ id: selected.id, invite: "1" })}
            />

            {detail.legal && (detail.legal.severity === "warning" || detail.legal.severity === "danger") && (
              <div className={cn("mt-5 flex items-start gap-3 rounded-2xl border px-4 py-3 text-sm", detail.legal.severity === "danger" ? "border-red-200 bg-red-50 text-red-900" : "border-amber-200 bg-amber-50 text-amber-900")}>
                <Scale className="mt-0.5 h-5 w-5 shrink-0" />
                <p>
                  <span className="font-semibold">Annonce légale : {detail.legal.summary}.</span> Une entreprise en difficulté change parfois de banque, et les fraudeurs s&apos;en servent comme prétexte : confirmez tout nouvel IBAN par téléphone.
                </p>
              </div>
            )}

            {detail.banks.some((b) => b.is_active && b.verification === "unverified") && (
              <div className="mt-5 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
                <p>
                  <span className="font-semibold">Coordonnées bancaires modifiées récemment et non vérifiées.</span> Avant tout paiement, confirmez par téléphone au numéro de confiance ci-dessous — jamais celui indiqué dans un mail.
                </p>
              </div>
            )}

            <div className="mt-6 grid gap-5 xl:grid-cols-2">
              {/* Identité */}
              <Panel title="Carte d'identité" icon={Building2}>
                <Row icon={Globe} label="Domaines connus">
                  <div className="flex flex-wrap gap-1.5">{selected.email_domains.map((d) => <Badge key={d} tone="blue">{d}</Badge>)}</div>
                </Row>
                <Row icon={MapPin} label="Adresse">{selected.address ?? "—"} · {selected.country}</Row>
                <Row icon={Globe} label="Site web">{selected.website ?? "—"}</Row>
                <Row icon={Landmark} label="Volume d'échanges">{eur(detail.total)} sur {detail.count} opérations</Row>
              </Panel>

              {/* Registres officiels */}
              <Panel title="Registres officiels" icon={Scale}>
                <Row icon={Building2} label="SIREN">{selected.siren ? selected.siren.replace(/(\d{3})(?=\d)/g, "$1 ") : "Non renseigné"}</Row>
                <Row icon={Receipt} label="N° de TVA">
                  {detail.vat ? (
                    <span>
                      <span className="font-mono">{detail.vat.vat}</span>{" "}
                      <span className={cn("text-xs", detail.vat.status === "valid" ? "text-emerald-700" : detail.vat.status === "invalid" ? "text-red-700" : "text-slate-500")}>
                        {{ valid: "· actif (VIES)", invalid: "· inconnu du registre VIES", unavailable: "· registre VIES indisponible", simulated: "· calculé (VIES simulé en démo)" }[detail.vat.status]}
                      </span>
                    </span>
                  ) : "—"}
                </Row>
                <Row icon={Scale} label="Annonces légales (BODACC)">
                  {!detail.legal ? (
                    <span className="text-slate-500">{selected.siren ? "Registre indisponible pour le moment" : "SIREN nécessaire"}</span>
                  ) : detail.legal.notices.length === 0 ? (
                    <span className="text-emerald-700">Aucune annonce : ni procédure collective, ni radiation</span>
                  ) : (
                    <ul className="space-y-1">
                      {detail.legal.notices.slice(0, 3).map((n, i) => (
                        <li key={i} className={cn(n.kind === "collective" || n.kind === "radiation" ? "text-amber-800" : "text-slate-700")}>
                          {shortDate(n.date)} · {n.detail ?? n.label}
                        </li>
                      ))}
                    </ul>
                  )}
                  {detail.legal?.simulated && <span className="mt-0.5 block text-[11px] text-slate-400">Annonce simulée (entreprise fictive de la démo)</span>}
                </Row>
                {selected.kind === "supplier" && (
                  <Row icon={ShieldCheck} label="Attestation de vigilance URSSAF">
                    {(() => {
                      const expired = selected.urssaf_status === "valid" && selected.urssaf_valid_until && new Date(selected.urssaf_valid_until) < new Date();
                      const st = expired ? "expired" : selected.urssaf_status;
                      return (
                        <>
                          <span className={cn("font-medium", st === "valid" ? "text-emerald-700" : st ? "text-red-700" : "text-amber-700")}>
                            {st === "valid" && selected.urssaf_valid_until
                              ? `En règle · valable jusqu'au ${shortDate(selected.urssaf_valid_until)}`
                              : st === "expired"
                                ? `Expirée depuis le ${selected.urssaf_valid_until ? shortDate(selected.urssaf_valid_until) : "—"} : redemandez-la`
                                : st === "invalid"
                                  ? "Code refusé par l'URSSAF : attestation possiblement falsifiée"
                                  : "Non fournie (obligatoire au-delà de 5 000 € HT de prestations)"}
                          </span>
                          <details className="mt-1.5">
                            <summary className="cursor-pointer text-xs font-medium text-brand-700">Vérifier une attestation</summary>
                            <ActionForm action={verifyUrssaf} submit="Vérifier auprès de l'URSSAF" hidden={{ counterpartyId: selected.id }} className="mt-2" submitClassName="text-xs px-3 py-1.5">
                              <input name="code" required placeholder="Code de sécurité (bas de l'attestation)" autoComplete="off" className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm uppercase" />
                            </ActionForm>
                          </details>
                        </>
                      );
                    })()}
                  </Row>
                )}
              </Panel>

              {/* Contacts de confiance */}
              <Panel title="Interlocuteurs" icon={Phone} action={<button className="text-brand-600 hover:underline"><Plus className="h-4 w-4" /></button>}>
                <ul className="divide-y divide-slate-100">
                  {detail.contacts.map((c) => (
                    <li key={c.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5">
                      <Avatar name={c.full_name} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-1 text-sm font-medium">
                          {c.full_name}
                          {c.is_verified && <BadgeCheck className="h-4 w-4 text-brand-600" />}
                        </p>
                        <p className="truncate text-xs text-slate-500">{c.job_title}</p>
                      </div>
                      <div className="basis-full pl-11 text-xs sm:basis-auto sm:pl-0 sm:text-right">
                        {c.phone && <a href={`tel:${c.phone.replace(/\s/g, "")}`} className="font-medium text-slate-800 hover:text-brand-700">{c.phone}</a>}
                        {(() => {
                          const sim = detail.sims.get(c.id);
                          if (sim?.kind === "recent_swap") return <p className="font-medium text-red-700" title="Contrôle opérateur simulé en démo">⚠ SIM changée il y a {sim.days} j</p>;
                          if (sim?.kind === "no_recent_swap") return <p className="text-emerald-700">SIM inchangée récemment</p>;
                          return null;
                        })()}
                        {c.email && <p className="flex min-w-0 items-center gap-1 text-slate-500 sm:justify-end"><Mail className="h-3 w-3 shrink-0" /><span className="truncate">{c.email}</span></p>}
                      </div>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-xs text-slate-500">
                  <BadgeCheck className="mr-1 inline h-3.5 w-3.5 text-brand-600" />
                  Numéros vérifiés : à utiliser pour tout contre-appel.
                </p>
              </Panel>

              {/* IBAN */}
              <Panel title="Coordonnées bancaires" icon={Landmark} className="xl:col-span-2">
                <ul className="space-y-2">
                  {detail.banks.map((b) => {
                    const v = VERIFICATION[b.verification];
                    const foreign = ibanCountry(b.iban) !== selected.country;
                    return (
                      <li
                        key={b.id}
                        className={cn(
                          "flex flex-wrap items-center gap-3 rounded-xl px-4 py-3",
                          b.is_active ? (b.verification === "unverified" ? "bg-amber-50 ring-1 ring-amber-200" : "bg-surface-2") : "opacity-60",
                        )}
                      >
                        <div className="min-w-0 basis-full sm:basis-auto sm:flex-1">
                          <p className="break-all font-mono text-sm tracking-wide">{formatIban(b.iban)}</p>
                          <p className="text-xs text-slate-500">
                            {b.bank_name} · {b.holder_name} · ajouté le {shortDate(b.created_at)}
                            {b.source === "email" && " · depuis un mail"}
                          </p>
                        </div>
                        {foreign && <Badge tone="red">Pays : {ibanCountry(b.iban)}</Badge>}
                        <Badge tone={v.tone}>{v.label}</Badge>
                        <Badge tone={b.is_active ? "blue" : "slate"}>{b.is_active ? "Actif" : "Ancien"}</Badge>
                      </li>
                    );
                  })}
                </ul>
              </Panel>

              {/* Activité */}
              <Panel title="Dernières opérations" icon={Landmark}>
                <ul className="divide-y divide-slate-100">
                  {detail.txs.map((t) => (
                    <li key={t.id} className="flex items-center justify-between py-2 text-sm">
                      <span className="truncate text-slate-600">{shortDate(t.booking_date)} · {t.label.replace(/^(VIR|PRLV) /, "")}</span>
                      <span className={cn("shrink-0 font-medium tabular-nums", Number(t.amount) < 0 ? "text-slate-800" : "text-emerald-700")}>
                        {Number(t.amount) > 0 ? "+" : ""}{eur(t.amount)}
                      </span>
                    </li>
                  ))}
                  {!detail.txs.length && <li className="py-3 text-sm text-slate-500">Aucune opération.</li>}
                </ul>
              </Panel>
              <Panel title="Factures" icon={Landmark}>
                <ul className="divide-y divide-slate-100">
                  {detail.invoices.map((i) => (
                    <li key={i.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                      <span className="text-slate-600">{i.number ?? i.external_number} · {i.issue_date && shortDate(i.issue_date)}</span>
                      <span className="flex items-center gap-2">
                        <Badge tone={i.status === "paid" ? "green" : "amber"}>{i.status === "paid" ? "Payée" : "À régler"}</Badge>
                        <span className="font-medium tabular-nums">{eur(i.total_ttc)}</span>
                      </span>
                    </li>
                  ))}
                  {!detail.invoices.length && <li className="py-3 text-sm text-slate-500">Aucune facture.</li>}
                </ul>
              </Panel>
            </div>
          </div>
        ) : (
          <div className="flex h-full flex-col items-center justify-center text-slate-400">
            <Building2 className="mb-3 h-12 w-12" strokeWidth={1.2} />
            <p className="text-sm">Sélectionnez un contact pour voir sa carte d&apos;identité</p>
          </div>
        )}
      </section>
    </div>
  );
}

function Panel({ title, icon: Icon, action, className, children }: { title: string; icon: typeof Building2; action?: React.ReactNode; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("rounded-2xl border border-slate-200 p-5", className)}>
      <div className="mb-3 flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-800"><Icon className="h-4 w-4 text-slate-400" />{title}</h3>
        {action}
      </div>
      {children}
    </div>
  );
}

function Row({ icon: Icon, label, children }: { icon: typeof Globe; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 py-2 text-sm">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:gap-3">
        <span className="text-slate-500 sm:w-36 sm:shrink-0">{label}</span>
        <div className="min-w-0 flex-1 break-words text-slate-800">{children}</div>
      </div>
    </div>
  );
}

/** Pastille d'état réseau dans la liste (icône + texte accessible, jamais la couleur seule). */
function StatusDot({ status }: { status?: NetworkStatus }) {
  if (status?.state === "member")
    return <span title={`Certifiée · ${LEVELS[status.level].short}`} className="shrink-0 text-emerald-600"><BadgeCheck className="h-4 w-4" /><span className="sr-only">Certifiée</span></span>;
  if (status?.state === "invited")
    return <span title="Invitation en cours" className="shrink-0 text-slate-400"><Clock className="h-4 w-4" /><span className="sr-only">Invitation en cours</span></span>;
  return null;
}

/** Bloc « Réseau Sentinelle » de la fiche : certifié, invité, ou à inviter. */
function NetworkPanel({ status, name, counterpartyId, email, orgName, canInvite, openInvite, inviteHref }: {
  status?: NetworkStatus; name: string; counterpartyId: string; email: string; orgName: string; canInvite: boolean; openInvite: boolean; inviteHref: string;
}) {
  if (status?.state === "member") {
    return (
      <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <ShieldCheck className="h-5 w-5 text-emerald-600" />
          <p className="flex-1 text-sm font-semibold text-emerald-900">{status.orgName} est certifiée sur le Réseau Sentinelle</p>
          <LevelBadge level={status.level} size="md" />
          {status.slug && (
            <Link href={`/reseau/entreprises/${status.slug}`} className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline">
              Voir sa page <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>
        <ul className="mt-3 grid gap-1.5 text-sm sm:grid-cols-2">
          {LEVELS.slice(1).map((l) => (
            <li key={l.level} className={cn("flex items-center gap-2", l.level <= status.level ? "text-slate-700" : "text-slate-400")}>
              {l.level <= status.level ? <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" /> : <Clock className="h-4 w-4 shrink-0" />}
              {l.description}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-slate-500">
          Reliée depuis {smartTime(status.since)}. Ses mails et IBAN sont comparés automatiquement à sa page ; en cas de doute, « Demander confirmation » apparaît directement sur l&apos;alerte.
        </p>
      </div>
    );
  }
  if (status?.state === "invited") {
    return (
      <div className="mt-5 flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 p-4 text-sm">
        <Clock className="h-5 w-5 text-slate-400" />
        <p className="flex-1">
          <span className="font-semibold">Invitation {status.status === "opened" ? "ouverte" : "envoyée"}</span>
          <span className="text-slate-500"> à {status.email} · {smartTime(status.at)}</span>
        </p>
        <Badge tone={status.status === "opened" ? "amber" : "slate"}>{status.status === "opened" ? "Ouverte" : "En attente"}</Badge>
      </div>
    );
  }
  if (!canInvite) return null;
  return (
    <div className="mt-5 rounded-2xl border border-dashed border-brand-200 bg-brand-50/30 p-4">
      <div className="flex flex-wrap items-center gap-3">
        <Network className="h-5 w-5 text-brand-600" />
        <div className="flex-1 text-sm">
          <p className="font-semibold">{name} n&apos;est pas encore dans le Réseau Sentinelle</p>
          <p className="text-slate-500">Invitez-le : ses mails et IBAN seront vérifiés, et il pourra confirmer vos demandes sensibles.</p>
        </div>
        {!openInvite && (
          <Link href={inviteHref} className="inline-flex items-center gap-1.5 rounded-full bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
            <UserPlus className="h-4 w-4" /> Inviter
          </Link>
        )}
      </div>
      {openInvite && (
        <ActionForm action={invitePartner} submit="Envoyer l'invitation" hidden={{ counterpartyId }} className="mt-4">
          <div className="grid gap-3 md:grid-cols-2">
            <label className="text-sm">
              <span className="mb-1.5 block font-medium text-slate-700">Email du contact</span>
              <input name="email" type="email" required defaultValue={email} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm" />
            </label>
            <label className="text-sm">
              <span className="mb-1.5 block font-medium text-slate-700">Message (optionnel)</span>
              <input
                name="message"
                maxLength={500}
                defaultValue={`Bonjour, pour sécuriser nos échanges et nos paiements, ${orgName} vous invite à certifier vos coordonnées sur le Réseau Sentinelle.`}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm"
              />
            </label>
          </div>
          <p className="flex items-center gap-1.5 text-xs text-slate-500"><Send className="h-3 w-3" /> Il crée sa page en quelques minutes ; vous êtes prévenu dès qu&apos;il a rejoint.</p>
        </ActionForm>
      )}
    </div>
  );
}
