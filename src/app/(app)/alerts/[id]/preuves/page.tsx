import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Download } from "lucide-react";
import { z } from "zod";
import { getSession } from "@/core/auth/session";
import { audit } from "@/core/audit/log";
import { alertEvidence } from "@/core/evidence/evidence";
import { PrintButton } from "./print-button";

export const metadata: Metadata = { title: "Dossier de preuves" };

const PRINT_CSS = `@media print {
  @page { margin: 16mm; }
  body * { visibility: hidden; }
  #dossier-preuves, #dossier-preuves * { visibility: visible; }
  #dossier-preuves { position: absolute; inset: 0; padding: 0; }
  .no-print { display: none !important; }
}`;

const fmt = (iso: string | null) => (iso ? new Date(iso).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" }) : "—");

/** Dossier de preuves imprimable (PDF) : à remettre à la banque, à la police ou à l'assureur. */
export default async function EvidencePage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  const ev = await alertEvidence(id.data, session.email);
  if (!ev || ev.meta.organizationId !== session.organization.id) notFound();
  await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: "evidence.viewed", entityType: "alert", entityId: id.data, metadata: { sha256: ev.sha256 } });

  const sections = [...new Set(ev.rows.map((r) => r.section))];
  return (
    <div className="mx-auto max-w-3xl px-5 pb-16 pt-8 sm:px-6">
      <style>{PRINT_CSS}</style>
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link href={`/a-traiter?item=alert:${id.data}`} className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900">
          <ArrowLeft className="h-4 w-4" /> Retour à l&apos;alerte
        </Link>
        <div className="flex flex-wrap gap-2">
          <a href={`/api/evidence/${id.data}?format=csv`} className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-50"><Download className="h-4 w-4" /> CSV (Excel)</a>
          <a href={`/api/evidence/${id.data}?format=json`} className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-50"><Download className="h-4 w-4" /> JSON</a>
          <PrintButton />
        </div>
      </div>

      <article id="dossier-preuves" className="text-slate-800">
        <header className="border-b-2 border-slate-900 pb-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Dossier de preuves · Sentinelle</p>
          <h1 className="mt-1 text-2xl font-semibold text-slate-900">{ev.meta.title}</h1>
          <dl className="mt-4 grid gap-x-8 gap-y-1 text-sm sm:grid-cols-2">
            <div className="flex gap-2"><dt className="w-32 shrink-0 text-slate-500">Entreprise</dt><dd>{ev.meta.company}{ev.meta.siren ? ` · SIREN ${ev.meta.siren}` : ""}</dd></div>
            <div className="flex gap-2"><dt className="w-32 shrink-0 text-slate-500">Gravité / statut</dt><dd>{ev.meta.level} · {ev.meta.status}</dd></div>
            <div className="flex gap-2"><dt className="w-32 shrink-0 text-slate-500">Montant en jeu</dt><dd>{ev.meta.amountAtStake != null ? `${ev.meta.amountAtStake.toLocaleString("fr-FR")} €` : "—"}</dd></div>
            <div className="flex gap-2"><dt className="w-32 shrink-0 text-slate-500">Référence</dt><dd className="font-mono text-xs">{ev.meta.alertId}</dd></div>
            <div className="flex gap-2"><dt className="w-32 shrink-0 text-slate-500">Établi le</dt><dd>{fmt(ev.meta.generatedAt)} par {ev.meta.generatedBy}</dd></div>
          </dl>
        </header>

        {sections.map((sec) => (
          <section key={sec} className="mt-8 break-inside-avoid">
            <h2 className="border-b border-slate-300 pb-1 text-base font-semibold text-slate-900">{sec}</h2>
            <table className="mt-2 w-full border-collapse text-sm">
              <tbody>
                {ev.rows.filter((r) => r.section === sec).map((r, i) => (
                  <tr key={i} className="border-b border-slate-100 align-top">
                    <td className="w-32 py-2 pr-3 text-xs tabular-nums text-slate-500">{fmt(r.at)}</td>
                    <td className="w-44 py-2 pr-3 font-medium text-slate-700">{r.item}</td>
                    <td className="whitespace-pre-wrap break-words py-2 text-slate-900">{r.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        ))}

        <footer className="mt-10 border-t border-slate-300 pt-4 text-xs leading-relaxed text-slate-500">
          <p>Empreinte SHA-256 du contenu : <span className="break-all font-mono text-slate-700">{ev.sha256}</span></p>
          <p className="mt-1">
            Cette empreinte permet de vérifier que les informations n&apos;ont pas été modifiées depuis leur export : chaque consultation et chaque export sont inscrits dans le journal d&apos;audit de Sentinelle.
            Les horodatages sont ceux de la réception et de l&apos;analyse par Sentinelle.
          </p>
        </footer>
      </article>
    </div>
  );
}
