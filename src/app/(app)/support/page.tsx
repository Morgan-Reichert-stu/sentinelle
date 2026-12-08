import type { Metadata } from "next";
import Link from "next/link";
import type { SupabaseClient } from "@supabase/supabase-js";
import { PageHeader, Badge } from "@/components/ui";
import { getSession } from "@/core/auth/session";
import { createClient } from "@/lib/supabase/server";
import { onDutyNow } from "@/core/support/tickets";
import { KIND_LABEL, STATUS_LABEL, ticketRef, type TicketKind, type TicketStatus } from "@/core/support/ticket-labels";
import { OnDutyBox } from "@/components/support/on-duty";
import { NewTicketForm } from "./new-ticket-form";

export const metadata: Metadata = { title: "Aide et support" };

type Row = { id: string; number: number; kind: TicketKind; subject: string; status: TicketStatus; updated_at: string; created_at: string };

const fmt = (d: string) => new Date(d).toLocaleString("fr-FR", { timeZone: "Europe/Paris", dateStyle: "short", timeStyle: "short" });

/**
 * Aide et support : demandes de l'entreprise (lues avec la session de la personne : la RLS ne montre que celles
 * de son entreprise, sans les notes internes de l'équipe), nouvelle demande, équipe de permanence.
 */
export default async function SupportPage() {
  const session = await getSession();
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const [{ data }, duty] = await Promise.all([
    supabase.from("support_tickets").select("id, number, kind, subject, status, updated_at, created_at").eq("organization_id", session.organization.id).order("updated_at", { ascending: false }).limit(100),
    onDutyNow(),
  ]);
  const rows = (data ?? []) as Row[];
  const open = rows.filter((r) => r.status !== "resolved" && r.status !== "closed");

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-6 py-6 xl:px-8">
      <PageHeader
        title="Aide et support"
        description={`Vos échanges avec l'équipe Sentinelle. Toutes les personnes de ${session.organization.name} voient les demandes de l'entreprise ; les réponses arrivent aussi par mail à la personne qui a écrit.`}
      />

      <OnDutyBox duty={duty} />

      <section aria-labelledby="mine-title">
        <h2 id="mine-title" className="mb-3 text-lg font-semibold text-slate-900">
          Demandes de l&apos;entreprise {open.length > 0 && <span className="text-sm font-normal text-slate-500">· {open.length} en cours</span>}
        </h2>
        {rows.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-8 text-center text-sm text-slate-600">Aucune demande pour le moment. Utilisez le formulaire ci-dessous pour écrire à l&apos;équipe.</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full min-w-[36rem] text-left text-sm">
              <caption className="sr-only">Demandes d&apos;assistance de l&apos;entreprise</caption>
              <thead>
                <tr className="border-b border-slate-100 text-xs text-slate-500">
                  <th scope="col" className="px-4 py-2.5 font-medium">N°</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">Sujet</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">État</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">Mise à jour</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-xs">{ticketRef(r.number)}</td>
                    <td className="px-4 py-3">
                      <Link href={`/support/${r.id}`} className="font-medium text-brand-700 underline-offset-4 hover:underline focus-visible:outline-3 focus-visible:outline-brand-600/40">{r.subject}</Link>
                      <span className="block text-xs text-slate-500">{KIND_LABEL[r.kind]}</span>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={r.status === "waiting_customer" ? "amber" : r.status === "resolved" || r.status === "closed" ? "green" : "blue"}>{STATUS_LABEL[r.status].customer}</Badge>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-500">{fmt(r.updated_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section aria-labelledby="new-title" className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 id="new-title" className="mb-2 text-lg font-semibold text-slate-900">Nouvelle demande</h2>
        <NewTicketForm />
      </section>

      <p className="text-sm text-slate-600">
        Vous pensez avoir payé un fraudeur ? N&apos;attendez pas notre réponse : suivez la marche à suivre <Link href="/urgence" className="font-medium text-red-700 underline underline-offset-4">J&apos;ai payé un fraudeur</Link>.
      </p>
    </div>
  );
}
