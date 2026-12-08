import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { PageHeader, Badge } from "@/components/ui";
import { getSession } from "@/core/auth/session";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/core/staff/db";
import { KIND_LABEL, STATUS_LABEL, ticketRef, type TicketKind, type TicketStatus } from "@/core/support/ticket-labels";
import { ReplyForm, RatingForm } from "./ticket-forms";

export const metadata: Metadata = { title: "Demande d'assistance" };

type Ticket = { id: string; number: number; kind: TicketKind; subject: string; status: TicketStatus; created_at: string; satisfaction: number | null; merged_into: string | null };
type Message = { id: string; author_kind: "customer" | "staff" | "system"; body: string; created_at: string };
type Attachment = { id: string; message_id: string | null; filename: string; size: number };

const fmt = (d: string) => new Date(d).toLocaleString("fr-FR", { timeZone: "Europe/Paris", dateStyle: "long", timeStyle: "short" });
const size = (n: number) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} Ko` : `${(n / 1024 / 1024).toFixed(1).replace(".", ",")} Mo`);

/** Conversation d'une demande : lue avec la session de la personne (RLS : son entreprise, jamais les notes internes). */
export default async function SupportTicketPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const session = await getSession();
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { data } = await supabase.from("support_tickets").select("id, number, kind, subject, status, created_at, satisfaction, merged_into").eq("id", id).maybeSingle();
  const t = data as Ticket | null;
  if (!t) notFound();
  const [{ data: msgs }, { data: atts }, merged] = await Promise.all([
    supabase.from("support_messages").select("id, author_kind, body, created_at").eq("ticket_id", id).order("created_at"),
    supabase.from("support_attachments").select("id, message_id, filename, size").eq("ticket_id", id),
    t.merged_into ? supabase.from("support_tickets").select("id, number").eq("id", t.merged_into).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  const messages = (msgs ?? []) as Message[];
  const attachments = (atts ?? []) as Attachment[];
  const mergedInto = merged.data as { id: string; number: number } | null;
  const done = t.status === "resolved" || t.status === "closed";

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-6 py-6 xl:px-8">
      <nav aria-label="Fil d'Ariane" className="text-sm"><Link href="/support" className="text-brand-700 underline-offset-4 hover:underline">← Aide et support</Link></nav>
      <PageHeader title={t.subject} description={`${ticketRef(t.number)} · ${KIND_LABEL[t.kind]} · ouverte le ${fmt(t.created_at)}`} actions={<Badge tone={t.status === "waiting_customer" ? "amber" : done ? "green" : "blue"}>{STATUS_LABEL[t.status].customer}</Badge>} />

      {mergedInto && (
        <p role="status" className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-700 ring-1 ring-slate-200">
          Cette demande a été regroupée avec <Link className="font-semibold text-brand-700 underline" href={`/support/${mergedInto.id}`}>{ticketRef(mergedInto.number)}</Link> : la suite de l&apos;échange se trouve là-bas.
        </p>
      )}

      <section aria-labelledby="conv-title">
        <h2 id="conv-title" className="sr-only">Échanges</h2>
        <ol className="space-y-3">
          {messages.map((m) =>
            m.author_kind === "system" ? (
              <li key={m.id} className="text-center text-xs text-slate-500">{m.body} · {fmt(m.created_at)}</li>
            ) : (
              <li key={m.id} className={`rounded-xl p-4 ring-1 ${m.author_kind === "staff" ? "ml-6 bg-brand-50 ring-brand-100" : "mr-6 bg-white ring-slate-200"}`}>
                <p className="mb-1.5 text-xs text-slate-600">
                  <span className="font-semibold text-slate-800">{m.author_kind === "staff" ? "Équipe Sentinelle" : session.organization.name}</span> · {fmt(m.created_at)}
                </p>
                <p className="whitespace-pre-line text-sm leading-relaxed text-slate-900">{m.body}</p>
                {attachments.filter((a) => a.message_id === m.id).map((a) => (
                  <a key={a.id} href={`/support/piece/${a.id}`} className="mt-2 block text-sm text-brand-700 underline-offset-4 hover:underline">📎 {a.filename} <span className="text-xs text-slate-500">({size(a.size)})</span></a>
                ))}
              </li>
            ),
          )}
        </ol>
      </section>

      {done && t.satisfaction == null && !mergedInto && (
        <section aria-labelledby="rate-title" className="rounded-xl border border-emerald-200 bg-emerald-50 p-5">
          <h2 id="rate-title" className="mb-2 font-semibold text-slate-900">Votre avis sur notre réponse</h2>
          <RatingForm ticketId={t.id} />
        </section>
      )}
      {t.satisfaction != null && <p className="text-sm text-slate-600">Merci, vous avez noté cette réponse {t.satisfaction} sur 5.</p>}

      {t.status !== "closed" && !mergedInto ? (
        <section aria-labelledby="reply-title" className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 id="reply-title" className="mb-2 font-semibold text-slate-900">Répondre à l&apos;équipe</h2>
          <ReplyForm ticketId={t.id} reopen={t.status === "resolved"} />
        </section>
      ) : (
        !mergedInto && <p className="text-sm text-slate-600">Cette demande est close. Besoin d&apos;autre chose ? <Link href="/support" className="font-medium text-brand-700 underline">Ouvrez une nouvelle demande</Link>.</p>
      )}
    </div>
  );
}
