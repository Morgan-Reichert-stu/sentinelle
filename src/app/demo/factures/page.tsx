import Link from "next/link";
import { AlertTriangle, FileText, FlaskConical, Loader2, ShieldCheck } from "lucide-react";
import { getSession } from "@/core/auth/session";
import { isSentinelleOn } from "@/core/demo/mode";
import { latestInvestigations } from "@/core/security/investigations";
import { createClient } from "@/lib/supabase/server";
import { eur, shortDate } from "@/lib/format";
import { maskIban } from "@/lib/iban";
import { cn } from "@/components/ui";
import { simulateInvoice } from "./actions";

/**
 * BUREAU SIMULÉ — portail de factures électroniques reçues (plateforme agréée
 * générique, fictive). Sentinelle y ajoute son verdict : la facture demande-t-elle
 * de payer la bonne personne ?
 */
export default async function DemoInvoicesPage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const { id } = await searchParams;
  const session = await getSession();
  const on = await isSentinelleOn();
  const supabase = await createClient();
  const { data: invoices } = await supabase
    .from("invoices")
    .select("id, external_number, issue_date, due_date, total_ttc, payment_iban, platform, einvoice_format, counterparties(name)")
    .eq("organization_id", session.organization.id)
    .eq("direction", "purchase")
    .eq("source", "einvoice")
    .order("created_at", { ascending: false })
    .limit(20);
  const list = invoices ?? [];
  const inv = await latestInvestigations("invoice", list.map((i) => i.id));
  const selected = list.find((i) => i.id === id) ?? list[0];
  const verdict = selected ? inv.get(selected.id) : undefined;

  return (
    <div className="flex h-full bg-slate-50">
      <aside className="w-80 shrink-0 border-r bg-white">
        <div className="flex items-center justify-between border-b px-5 py-4">
          <p className="flex items-center gap-2 font-semibold text-slate-800"><FileText className="h-5 w-5 text-indigo-600" /> Factures reçues</p>
          <details className="relative">
            <summary className="flex cursor-pointer list-none items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50">
              <FlaskConical className="h-4 w-4" /> Simuler
            </summary>
            <div className="absolute right-0 z-10 mt-2 w-72 space-y-1 rounded-2xl bg-white p-2 shadow-xl ring-1 ring-slate-200">
              <form action={simulateInvoice}>
                <input type="hidden" name="scenario" value="fraud" />
                <button className="w-full rounded-xl px-3 py-2.5 text-left text-sm hover:bg-red-50">
                  <span className="font-medium text-red-700">Facture avec IBAN modifié</span>
                  <span className="block text-xs text-slate-500">Compte du fournisseur piraté sur sa plateforme</span>
                </button>
              </form>
              <form action={simulateInvoice}>
                <input type="hidden" name="scenario" value="legit" />
                <button className="w-full rounded-xl px-3 py-2.5 text-left text-sm hover:bg-emerald-50">
                  <span className="font-medium text-emerald-700">Facture habituelle</span>
                  <span className="block text-xs text-slate-500">IBAN certifié par le fournisseur</span>
                </button>
              </form>
            </div>
          </details>
        </div>
        <ul>
          {list.map((i) => {
            const v = inv.get(i.id);
            const risky = v && (v.risk_score ?? 0) >= 40;
            return (
              <li key={i.id}>
                <Link href={`/demo/factures?id=${i.id}`} className={cn("block border-b px-5 py-3.5 transition", i.id === selected?.id ? "bg-indigo-50/60" : "hover:bg-slate-50")}>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-sm font-semibold text-slate-800">{i.counterparties?.name}</span>
                    <span className="text-sm font-semibold tabular-nums">{eur(i.total_ttc)}</span>
                  </div>
                  <div className="mt-0.5 flex items-center justify-between text-xs text-slate-500">
                    <span>N° {i.external_number} · {i.issue_date && shortDate(i.issue_date)}</span>
                    {on && (v ? (risky ? <span className="font-semibold text-red-600">⚠ Sentinelle</span> : <span className="font-semibold text-emerald-600">✓ Sentinelle</span>) : <span className="text-slate-400">analyse…</span>)}
                  </div>
                </Link>
              </li>
            );
          })}
          {!list.length && <li className="px-5 py-10 text-center text-sm text-slate-500">Aucune facture électronique. Utilisez « Simuler » pour en recevoir une.</li>}
        </ul>
      </aside>

      <section className="min-w-0 flex-1 overflow-y-auto p-8">
        {selected ? (
          <div className="mx-auto max-w-3xl space-y-5">
            {/* Bandeau Sentinelle */}
            {on && (
              !verdict ? (
                <div className="flex items-center gap-3 rounded-2xl bg-white p-4 text-sm text-slate-600 ring-1 ring-slate-200">
                  <Loader2 className="h-5 w-5 animate-spin text-indigo-600" /> Sentinelle vérifie cette facture… (rechargez dans un instant)
                </div>
              ) : (verdict.risk_score ?? 0) >= 40 ? (
                <div className="rounded-2xl border-2 border-red-300 bg-red-50 p-5">
                  <p className="flex items-center gap-2 font-semibold text-red-800"><AlertTriangle className="h-5 w-5" /> Sentinelle : ne payez pas cette facture avant vérification</p>
                  <p className="mt-1 text-sm text-red-900">{verdict.summary}</p>
                  <p className="mt-2 text-sm font-medium text-red-900">{verdict.recommendation}</p>
                  <Link href="/a-traiter" className="mt-3 inline-flex rounded-full bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700">Voir l&apos;alerte et vérifier auprès du fournisseur</Link>
                </div>
              ) : (
                <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                  <p className="text-sm text-emerald-900"><span className="font-semibold">Sentinelle : facture vérifiée.</span> {verdict.summary}</p>
                </div>
              )
            )}

            {/* La facture */}
            <article className="rounded-2xl bg-white p-8 shadow-sm ring-1 ring-slate-200">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Facture électronique · {selected.einvoice_format?.toUpperCase()}</p>
                  <h1 className="mt-1 text-2xl font-semibold text-slate-900">{selected.counterparties?.name}</h1>
                  <p className="text-sm text-slate-500">Reçue via {selected.platform}</p>
                </div>
                <div className="text-right text-sm">
                  <p className="font-semibold">N° {selected.external_number}</p>
                  <p className="text-slate-500">Émise le {selected.issue_date && shortDate(selected.issue_date)}</p>
                  <p className="text-slate-500">Échéance {selected.due_date && shortDate(selected.due_date)}</p>
                </div>
              </div>
              <div className="mt-8 flex items-end justify-between border-t pt-6">
                <div className="text-sm">
                  <p className="text-slate-500">Règlement par virement</p>
                  <p className="font-mono text-base font-medium">{selected.payment_iban ? maskIban(selected.payment_iban) : "—"}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-slate-500">Total TTC</p>
                  <p className="text-3xl font-semibold tabular-nums">{eur(selected.total_ttc)}</p>
                </div>
              </div>
            </article>
            <p className="text-xs text-slate-400">Portail de démonstration : plateforme de facturation électronique fictive. Sentinelle reçoit une copie des données de la facture ; il ne la transporte pas.</p>
          </div>
        ) : (
          <div className="flex h-full flex-col items-center justify-center text-slate-400">
            <FileText className="mb-3 h-12 w-12" strokeWidth={1.2} />
            <p className="text-sm">Aucune facture sélectionnée</p>
          </div>
        )}
      </section>
    </div>
  );
}
