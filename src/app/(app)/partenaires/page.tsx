import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, BadgeCheck, Building2, Globe, Landmark, Mail, MapPin, Phone, Plus, ShieldCheck, UserPlus } from "lucide-react";
import { getSession } from "@/core/auth/session";
import { createClient } from "@/lib/supabase/server";
import { eur, shortDate } from "@/lib/format";
import { formatIban, ibanCountry } from "@/lib/iban";
import { Avatar, Badge, cn } from "@/components/ui";

export const metadata: Metadata = { title: "Partenaires" };

const TABS = [
  { id: "all", label: "Tous" },
  { id: "supplier", label: "Fournisseurs" },
  { id: "customer", label: "Clients" },
] as const;

const KIND_LABEL: Record<string, string> = { supplier: "Fournisseur", customer: "Client", partner: "Partenaire", other: "Autre" };

const VERIFICATION: Record<string, { label: string; tone: "green" | "amber" | "red" | "slate" }> = {
  callback_ok: { label: "Vérifié par contre-appel", tone: "green" },
  imported: { label: "Importé", tone: "slate" },
  unverified: { label: "Non vérifié", tone: "amber" },
  callback_failed: { label: "Contre-appel échoué", tone: "red" },
};

export default async function ContactsPage({ searchParams }: { searchParams: Promise<{ id?: string; k?: string }> }) {
  const { id, k = "all" } = await searchParams;
  const session = await getSession();
  const supabase = await createClient();
  const org = session.organization.id;

  const [{ data: cps }, { data: contacts }, { data: banks }] = await Promise.all([
    supabase.from("counterparties").select("*").eq("organization_id", org).order("name"),
    supabase.from("contacts").select("*").eq("organization_id", org),
    supabase.from("bank_accounts").select("*").eq("organization_id", org).order("created_at", { ascending: false }),
  ]);
  const all = cps ?? [];
  const list = all.filter((c) => k === "all" || c.kind === k);
  const selected = all.find((c) => c.id === id) ?? null;
  const unverifiedBy = new Set((banks ?? []).filter((b) => b.is_active && b.verification === "unverified").map((b) => b.counterparty_id));

  let detail = null;
  if (selected) {
    const [{ data: txs }, { data: invoices }] = await Promise.all([
      supabase.from("bank_transactions").select("*").eq("counterparty_id", selected.id).order("booking_date", { ascending: false }).limit(8),
      supabase.from("invoices").select("id, number, external_number, status, total_ttc, issue_date, direction").eq("counterparty_id", selected.id).order("issue_date", { ascending: false }).limit(6),
    ]);
    const { data: volume } = await supabase.from("bank_transactions").select("amount").eq("counterparty_id", selected.id);
    detail = {
      contacts: (contacts ?? []).filter((c) => c.counterparty_id === selected.id),
      banks: (banks ?? []).filter((b) => b.counterparty_id === selected.id),
      txs: txs ?? [],
      invoices: invoices ?? [],
      total: (volume ?? []).reduce((s, t) => s + Math.abs(Number(t.amount)), 0),
      count: volume?.length ?? 0,
    };
  }

  return (
    <div className="flex h-full">
      <section className={cn("flex w-full flex-col border-r border-slate-100 md:w-[340px] md:shrink-0 xl:w-[380px]", selected && "hidden md:flex")}>
        <div className="flex items-center justify-between px-5 pb-3 pt-5">
          <h1 className="text-[22px] font-normal">Partenaires</h1>
          <button className="inline-flex items-center gap-2 rounded-2xl bg-brand-100 px-4 py-2.5 text-sm font-semibold text-brand-900 hover:shadow-soft">
            <UserPlus className="h-4 w-4" /> Créer
          </button>
        </div>
        <nav className="flex gap-1 border-b border-slate-100 px-3">
          {TABS.map((t) => (
            <Link
              key={t.id}
              href={`/partenaires?k=${t.id}`}
              className={cn(
                "border-b-[3px] px-3 py-2.5 text-[13px] font-medium",
                k === t.id ? "border-brand-600 text-brand-700" : "border-transparent text-slate-500 hover:bg-surface-2",
              )}
            >
              {t.label} <span className="ml-1 text-xs text-slate-400">{all.filter((c) => t.id === "all" || c.kind === t.id).length}</span>
            </Link>
          ))}
        </nav>
        <ul className="flex-1 overflow-y-auto py-1">
          {list.map((c) => {
            const main = (contacts ?? []).find((x) => x.counterparty_id === c.id);
            return (
              <li key={c.id}>
                <Link
                  href={`/partenaires?k=${k}&id=${c.id}`}
                  className={cn("mx-2 flex items-center gap-3 rounded-full px-3 py-2.5 transition", c.id === id ? "bg-select" : "hover:bg-surface-2")}
                >
                  <Avatar name={c.name} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900">{c.name}</p>
                    <p className="truncate text-xs text-slate-500">{main ? `${main.full_name} · ${main.job_title ?? ""}` : KIND_LABEL[c.kind]}</p>
                  </div>
                  {unverifiedBy.has(c.id) && <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />}
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section className={cn("min-w-0 flex-1 overflow-y-auto", !selected && "hidden md:block")}>
        {selected && detail ? (
          <div className="px-6 py-6 xl:px-10">
            <Link href={`/partenaires?k=${k}`} className="mb-4 inline-block rounded-full px-3 py-1.5 text-sm text-slate-600 hover:bg-surface-2 md:hidden">← Retour</Link>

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

              {/* Contacts de confiance */}
              <Panel title="Interlocuteurs" icon={Phone} action={<button className="text-brand-600 hover:underline"><Plus className="h-4 w-4" /></button>}>
                <ul className="divide-y divide-slate-100">
                  {detail.contacts.map((c) => (
                    <li key={c.id} className="flex items-center gap-3 py-2.5">
                      <Avatar name={c.full_name} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-1 text-sm font-medium">
                          {c.full_name}
                          {c.is_verified && <BadgeCheck className="h-4 w-4 text-brand-600" />}
                        </p>
                        <p className="truncate text-xs text-slate-500">{c.job_title}</p>
                      </div>
                      <div className="text-right text-xs">
                        {c.phone && <p className="font-medium text-slate-800">{c.phone}</p>}
                        {c.email && <p className="flex items-center justify-end gap-1 text-slate-500"><Mail className="h-3 w-3" />{c.email}</p>}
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
                        <div className="min-w-0 flex-1">
                          <p className="font-mono text-sm tracking-wide">{formatIban(b.iban)}</p>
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
      <span className="w-36 shrink-0 text-slate-500">{label}</span>
      <div className="min-w-0 flex-1 text-slate-800">{children}</div>
    </div>
  );
}
