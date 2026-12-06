import type { Metadata } from "next";
import { approveTransfer } from "@/app/(app)/a-traiter/actions";
import { ActionForm } from "@/components/network/action-form";
import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, Clock, CreditCard, FileText, Landmark, Send, ShieldCheck, Wallet, X } from "lucide-react";
import { getSession } from "@/core/auth/session";
import { isSentinelleOn } from "@/core/demo/mode";
import { latestInvestigations } from "@/core/security/investigations";
import { createClient } from "@/lib/supabase/server";
import { eur, shortDate } from "@/lib/format";
import { maskIban } from "@/lib/iban";
import { Avatar, Badge, cn, type Tone } from "@/components/ui";
import { RiskChip, type Level } from "@/components/security/risk";
import { InvestigationPanel, type InvestigationView } from "@/components/security/investigation-panel";
import { LiveInvestigation } from "@/components/security/live-investigation";
import { isRecent } from "@/lib/format";
import { createTransfer } from "./actions";
import { PartnerVerification } from "@/components/network/partner-verification";

export const metadata: Metadata = { title: "Banque Pro" };

const TABS = [
  { id: "overview", label: "Vue d'ensemble", icon: Wallet },
  { id: "statement", label: "Relevé", icon: Landmark },
  { id: "payments", label: "Virements", icon: Send },
  { id: "invoices", label: "Factures", icon: FileText },
] as const;

const PAYMENT_STATUS: Record<string, { label: string; tone: Tone }> = {
  draft: { label: "Brouillon", tone: "slate" },
  pending_approval: { label: "À valider", tone: "amber" },
  approved: { label: "Validé", tone: "blue" },
  sent: { label: "Envoyé", tone: "green" },
  cancelled: { label: "Annulé", tone: "red" },
};

type Search = { tab?: string; id?: string; d?: string; new?: string };

export default async function FinancePage({ searchParams }: { searchParams: Promise<Search> }) {
  const { tab = "overview", id, d = "sale", new: showNew } = await searchParams;
  const on = await isSentinelleOn();
  const session = await getSession();
  const supabase = await createClient();
  const org = session.organization.id;

  const [{ data: txData }, { data: payData }, { data: invData }] = await Promise.all([
    supabase.from("bank_transactions").select("*, counterparties(name)").eq("organization_id", org).order("booking_date", { ascending: false }),
    supabase.from("payments").select("*, counterparties(name)").eq("organization_id", org).order("created_at", { ascending: false }),
    supabase.from("invoices").select("*, counterparties(name)").eq("organization_id", org).order("issue_date", { ascending: false }),
  ]);
  const txs = txData ?? [];
  const payments = payData ?? [];
  const invoices = invData ?? [];
  const payInv = on ? await latestInvestigations("payment", payments.map((p) => p.id)) : new Map<string, InvestigationView>();
  const { data: accounts } = await supabase
    .from("bank_accounts")
    .select("id, iban, is_active, verification, counterparties(name, kind)")
    .eq("organization_id", org)
    .eq("is_active", true);
  const beneficiaries = (accounts ?? []).filter((a) => a.counterparties?.kind === "supplier").sort((a, b) => (a.counterparties?.name ?? "").localeCompare(b.counterparties?.name ?? ""));
  const selectedPayment = payments.find((x) => x.id === id);

  const balance = txs.reduce((s, t) => s + Number(t.amount), 0);
  const now = new Date();
  const since = new Date(now.getTime() - 30 * 86_400_000);
  const thisMonth = txs.filter((t) => new Date(t.booking_date) >= since && t.label !== "Solde reporté");
  const inflow = thisMonth.filter((t) => Number(t.amount) > 0).reduce((s, t) => s + Number(t.amount), 0);
  const outflow = thisMonth.filter((t) => Number(t.amount) < 0).reduce((s, t) => s - Number(t.amount), 0);
  const toApprove = payments.filter((p) => p.status === "pending_approval" || p.status === "draft");
  const unpaidSales = invoices.filter((i) => i.direction === "sale" && i.status === "issued");
  const unpaidPurchases = invoices.filter((i) => i.direction === "purchase" && i.status === "issued");

  return (
    <div className="relative h-full overflow-y-auto px-6 py-5 xl:px-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Banque Pro</h1>
          <p className="text-xs text-slate-500">Espace entreprise · {session.organization.name}</p>
        </div>
        <Link href="/demo/banque?tab=payments&new=1" className="inline-flex items-center gap-2 rounded-2xl bg-brand-100 px-5 py-3 text-sm font-semibold text-brand-900 hover:shadow-soft">
          <Send className="h-4 w-4" /> Nouveau virement
        </Link>
      </div>

      {showNew && (
        <form action={createTransfer} className="mb-6 grid gap-4 rounded-2xl border border-brand-200 bg-brand-50/40 p-5 md:grid-cols-[2fr_1fr_1.5fr_auto] md:items-end">
          <label className="text-sm">
            <span className="mb-1.5 block font-medium text-slate-700">Bénéficiaire et IBAN</span>
            <select name="bankAccountId" required className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm">
              {beneficiaries.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.counterparties?.name} — {maskIban(a.iban)}{a.verification === "unverified" ? " (nouvel IBAN)" : ""}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm">
            <span className="mb-1.5 block font-medium text-slate-700">Montant (€)</span>
            <input name="amount" type="number" min="1" step="0.01" required defaultValue="14950" className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm" />
          </label>
          <label className="text-sm">
            <span className="mb-1.5 block font-medium text-slate-700">Libellé</span>
            <input name="label" maxLength={140} defaultValue="Règlement factures en attente" className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm" />
          </label>
          <div className="flex gap-2">
            <Link href="/demo/banque?tab=payments" className="rounded-full px-4 py-2.5 text-sm text-slate-600 ring-1 ring-slate-300 hover:bg-white">Annuler</Link>
            <button className="rounded-full bg-brand-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-700">Préparer le virement</button>
          </div>
        </form>
      )}

      <nav className="mb-6 flex gap-1 border-b border-slate-100">
        {TABS.map(({ id: t, label, icon: Icon }) => (
          <Link
            key={t}
            href={`/demo/banque?tab=${t}`}
            className={cn(
              "flex items-center gap-2 whitespace-nowrap border-b-[3px] px-4 py-2.5 text-sm font-medium",
              tab === t ? "border-brand-600 text-brand-700" : "border-transparent text-slate-500 hover:bg-surface-2",
            )}
          >
            <Icon className="h-4 w-4" /> {label}
            {t === "payments" && toApprove.length > 0 && <span className="rounded-full bg-amber-100 px-1.5 text-xs text-amber-800">{toApprove.length}</span>}
          </Link>
        ))}
      </nav>

      {tab === "overview" && (
        <div className="space-y-6">
          <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
            {/* Carte compte */}
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-600 via-brand-700 to-indigo-800 p-6 text-white">
              <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10" />
              <div className="absolute -bottom-20 right-24 h-40 w-40 rounded-full bg-white/5" />
              <div className="relative flex items-start justify-between">
                <div>
                  <p className="text-sm text-brand-100">Compte courant professionnel</p>
                  <p className="mt-1 font-mono text-xs tracking-widest text-brand-200">{maskIban("FR7630004012000001234567821")}</p>
                </div>
                <CreditCard className="h-7 w-7 text-brand-200" />
              </div>
              <p className="relative mt-8 text-4xl font-semibold tracking-tight tabular-nums">{eur(balance)}</p>
              <p className="relative text-sm text-brand-100">Solde au {now.toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}</p>
              <div className="relative mt-6 flex gap-3">
                <div className="glass flex-1 rounded-2xl px-4 py-3">
                  <p className="flex items-center gap-1 text-xs text-brand-100"><ArrowDownLeft className="h-3.5 w-3.5" /> Entrées sur 30 jours</p>
                  <p className="mt-0.5 font-semibold tabular-nums">+{eur(inflow)}</p>
                </div>
                <div className="glass flex-1 rounded-2xl px-4 py-3">
                  <p className="flex items-center gap-1 text-xs text-brand-100"><ArrowUpRight className="h-3.5 w-3.5" /> Sorties sur 30 jours</p>
                  <p className="mt-0.5 font-semibold tabular-nums">−{eur(outflow)}</p>
                </div>
              </div>
            </div>

            {/* Indicateurs */}
            <div className="grid grid-cols-2 gap-4">
              <Stat icon={Clock} label="Virements à valider" value={String(toApprove.length)} tone="amber" href="/demo/banque?tab=payments" />
              <Stat icon={FileText} label="Factures clients à encaisser" value={eur(unpaidSales.reduce((s, i) => s + Number(i.total_ttc), 0))} tone="blue" href="/demo/banque?tab=invoices&d=sale" />
              <Stat icon={FileText} label="Factures fournisseurs à payer" value={eur(unpaidPurchases.reduce((s, i) => s + Number(i.total_ttc), 0))} tone="violet" href="/demo/banque?tab=invoices&d=purchase" />
              <Stat icon={Landmark} label="Opérations sur 30 jours" value={String(thisMonth.length)} tone="teal" href="/demo/banque?tab=statement" />
            </div>
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <section className="rounded-2xl border border-slate-200 p-5">
              <h2 className="mb-3 text-sm font-semibold">Virements en attente</h2>
              <PaymentList payments={toApprove} inv={payInv} />
            </section>
            <section className="rounded-2xl border border-slate-200 p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold">Dernières opérations</h2>
                <Link href="/demo/banque?tab=statement" className="text-xs font-medium text-brand-600 hover:underline">Tout voir</Link>
              </div>
              <TxList txs={txs.slice(0, 8)} />
            </section>
          </div>
        </div>
      )}

      {tab === "statement" && (
        <section className="rounded-2xl border border-slate-200 px-5 py-3">
          <TxList txs={txs} grouped />
        </section>
      )}

      {tab === "payments" && (
        <div className="grid gap-6 xl:grid-cols-[1fr_1.2fr]">
          <section className="rounded-2xl border border-slate-200 p-5">
            <PaymentList payments={payments} inv={payInv} selectedId={id} />
          </section>
          <section>
            {(() => {
              const p = payments.find((x) => x.id === id);
              if (!p) return <p className="rounded-2xl border border-dashed border-slate-200 p-10 text-center text-sm text-slate-500">Sélectionnez un virement pour voir son analyse.</p>;
              return (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-slate-200 p-5">
                    <p className="text-sm text-slate-500">Virement vers</p>
                    <p className="text-xl font-medium">{p.counterparties?.name}</p>
                    <p className="mt-3 text-3xl font-semibold tabular-nums">{eur(p.amount)}</p>
                    <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                      <div><dt className="text-slate-500">IBAN</dt><dd className="font-mono">{maskIban(p.iban)}</dd></div>
                      <div><dt className="text-slate-500">Statut</dt><dd><Badge tone={PAYMENT_STATUS[p.status].tone}>{PAYMENT_STATUS[p.status].label}</Badge></dd></div>
                      <div><dt className="text-slate-500">Libellé</dt><dd>{p.label}</dd></div>
                      <div><dt className="text-slate-500">Créé le</dt><dd>{shortDate(p.created_at)}</dd></div>
                    </dl>
                  </div>
                </div>
              );
            })()}
          </section>
        </div>
      )}

      {on && selectedPayment && (payInv.get(selectedPayment.id) || isRecent(selectedPayment.created_at, 10)) && (
        <ExtensionCard>
          {payInv.get(selectedPayment.id) ? (
            <InvestigationPanel inv={payInv.get(selectedPayment.id)!} returnTo={`/demo/banque?tab=payments&id=${selectedPayment.id}`} compact>
              {payInv.get(selectedPayment.id)!.alert && (
                <PartnerVerification alertId={payInv.get(selectedPayment.id)!.alert!.id} returnTo={`/demo/banque?tab=payments&id=${selectedPayment.id}`} />
              )}
            </InvestigationPanel>
          ) : (
            <LiveInvestigation entityType="payment" entityId={selectedPayment.id} />
          )}
          {selectedPayment.status === "pending_approval" && (
            <div className="mt-3 border-t border-slate-100 pt-3" data-approve-transfer>
              <p className="mb-2 text-xs text-slate-500">Validation par une deuxième personne : refusée tant qu&apos;un contrôle n&apos;est pas levé (blocage, alerte ouverte, IBAN récent non vérifié, plafond).</p>
              <ActionForm action={approveTransfer} hidden={{ paymentId: selectedPayment.id }} submit="Valider ce virement" />
            </div>
          )}
        </ExtensionCard>
      )}

      {tab === "invoices" && (
        <section>
          <div className="mb-4 inline-flex rounded-full bg-surface-2 p-1">
            {[["sale", "Clients"], ["purchase", "Fournisseurs"]].map(([k, l]) => (
              <Link key={k} href={`/demo/banque?tab=invoices&d=${k}`} className={cn("rounded-full px-4 py-1.5 text-sm font-medium", d === k ? "bg-white shadow-soft" : "text-slate-600")}>{l}</Link>
            ))}
          </div>
          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full text-sm">
              <thead className="bg-surface-2/60 text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Numéro</th>
                  <th className="px-4 py-3 font-medium">{d === "sale" ? "Client" : "Fournisseur"}</th>
                  <th className="px-4 py-3 font-medium">Émise le</th>
                  <th className="px-4 py-3 font-medium">Échéance</th>
                  <th className="px-4 py-3 text-right font-medium">HT</th>
                  <th className="px-4 py-3 text-right font-medium">TTC</th>
                  <th className="px-4 py-3 font-medium">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoices.filter((i) => i.direction === d).map((i) => {
                  const late = i.status === "issued" && i.due_date && new Date(i.due_date) < now;
                  return (
                    <tr key={i.id} className="hover:bg-surface-2/50">
                      <td className="px-4 py-3 font-mono text-xs">{i.number ?? i.external_number}</td>
                      <td className="px-4 py-3">
                        <span className="flex items-center gap-2"><Avatar name={i.counterparties?.name ?? "?"} size="sm" />{i.counterparties?.name}</span>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{i.issue_date && shortDate(i.issue_date)}</td>
                      <td className="px-4 py-3 text-slate-600">{i.due_date && shortDate(i.due_date)}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-slate-600">{eur(i.total_ht)}</td>
                      <td className="px-4 py-3 text-right font-medium tabular-nums">{eur(i.total_ttc)}</td>
                      <td className="px-4 py-3">
                        <Badge tone={i.status === "paid" ? "green" : late ? "red" : "amber"}>
                          {i.status === "paid" ? "Payée" : late ? "En retard" : d === "sale" ? "À encaisser" : "À payer"}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Numérotation chronologique continue · factures émises non modifiables (correction par avoir) · mentions légales obligatoires incluses.
          </p>
        </section>
      )}
    </div>
  );
}

function Stat({ icon: Icon, label, value, tone, href }: { icon: typeof Clock; label: string; value: string; tone: "amber" | "blue" | "violet" | "teal"; href: string }) {
  const tones = { amber: "bg-amber-50 text-amber-600", blue: "bg-brand-50 text-brand-600", violet: "bg-violet-50 text-violet-600", teal: "bg-teal-50 text-teal-600" };
  return (
    <Link href={href} className="flex flex-col justify-between rounded-2xl border border-slate-200 p-4 transition hover:border-brand-200 hover:shadow-soft">
      <span className={cn("w-fit rounded-xl p-2", tones[tone])}><Icon className="h-4 w-4" /></span>
      <div className="mt-3">
        <p className="text-xl font-semibold tabular-nums">{value}</p>
        <p className="text-xs text-slate-500">{label}</p>
      </div>
    </Link>
  );
}

type TxRow = { id: string; booking_date: string; amount: number; label: string; counterparties: { name: string } | null };

function TxList({ txs, grouped = false }: { txs: TxRow[]; grouped?: boolean }) {
  const monthOf = (d: string) => new Date(d).toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
  return (
    <ul>
      {txs.map((t, idx) => {
        const month = monthOf(t.booking_date);
        const header = grouped && (idx === 0 || monthOf(txs[idx - 1].booking_date) !== month);
        const amount = Number(t.amount);
        const name = t.counterparties?.name ?? t.label.replace(/^(VIR|PRLV|CB) /, "").split(" — ")[0];
        return (
          <li key={t.id}>
            {header && <p className="mt-4 border-b border-slate-100 pb-2 text-xs font-semibold uppercase tracking-wider text-slate-400 first:mt-1">{month}</p>}
            <div className="flex items-center gap-3 py-2.5">
              <Avatar name={name} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-slate-800">{name}</p>
                <p className="truncate text-xs text-slate-500">{t.label}</p>
              </div>
              <span className="shrink-0 text-xs text-slate-500">{shortDate(t.booking_date)}</span>
              <span className={cn("w-28 shrink-0 text-right text-sm font-semibold tabular-nums", amount > 0 ? "text-emerald-600" : "text-slate-800")}>
                {amount > 0 ? "+" : ""}{eur(amount)}
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

type PaymentRow = { id: string; amount: number; status: string; label: string | null; created_at: string; risk_score: number | null; counterparties: { name: string } | null };

function PaymentList({ payments, inv, selectedId }: { payments: PaymentRow[]; inv: Map<string, { risk_level: string | null; risk_score: number | null }>; selectedId?: string }) {
  if (!payments.length) return <p className="py-6 text-center text-sm text-slate-500">Aucun virement en attente.</p>;
  return (
    <ul className="space-y-1">
      {payments.map((p) => {
        const i = inv.get(p.id);
        const st = PAYMENT_STATUS[p.status];
        return (
          <li key={p.id}>
            <Link
              href={`/demo/banque?tab=payments&id=${p.id}`}
              className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5 transition", selectedId === p.id ? "bg-select" : "hover:bg-surface-2")}
            >
              <Avatar name={p.counterparties?.name ?? "?"} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{p.counterparties?.name}</p>
                <p className="truncate text-xs text-slate-500">{p.label} · {shortDate(p.created_at)}</p>
              </div>
              {i?.risk_level && i.risk_level !== "none" ? <RiskChip level={i.risk_level as Level} score={i.risk_score} /> : <Badge tone={st.tone}>{st.label}</Badge>}
              <span className="w-24 shrink-0 text-right text-sm font-semibold tabular-nums">{eur(p.amount)}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Fenêtre de l'extension navigateur Sentinelle, posée sur le portail bancaire. */
function ExtensionCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="fixed right-6 top-[124px] z-40 w-[400px] animate-[fadein_.3s_ease-out] overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-slate-300">
      <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50 px-4 py-2.5">
        <span className="flex h-6 w-6 items-center justify-center rounded-md bg-gradient-to-br from-brand-500 to-indigo-600 text-white">
          <ShieldCheck className="h-3.5 w-3.5" />
        </span>
        <p className="text-sm font-semibold">Sentinelle</p>
        <span className="text-xs text-slate-500">· extension navigateur</span>
        <Link href="/demo/banque?tab=payments" className="ml-auto rounded p-1 text-slate-400 hover:bg-slate-200"><X className="h-4 w-4" /></Link>
      </div>
      <div className="max-h-[70vh] overflow-y-auto p-3">{children}</div>
    </div>
  );
}
