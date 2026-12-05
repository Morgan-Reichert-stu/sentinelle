import type { Metadata } from "next";
import { CheckCircle2, Clock, Inbox, Send, ShieldAlert, XCircle } from "lucide-react";
import { getSession } from "@/core/auth/session";
import { can } from "@/core/auth/permissions";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { dateTime, smartTime } from "@/lib/format";
import { Avatar, Badge } from "@/components/ui";
import { ActionForm } from "@/components/network/action-form";
import { respondToVerification } from "../actions";

export const metadata: Metadata = { title: "Demandes reçues" };

const STATUS = {
  pending: { label: "En attente", tone: "amber" },
  confirmed: { label: "Confirmée", tone: "green" },
  denied: { label: "Démentie", tone: "red" },
  expired: { label: "Expirée", tone: "slate" },
} as const;

/**
 * Panneau du PARTENAIRE : les confirmations demandées par ses clients.
 * Le contexte affiché est volontairement minimal (jamais le mail complet).
 */
export default async function RequestsPage() {
  const session = await getSession();
  const supabase = await createClient();
  const org = session.organization.id;
  const canRespond = can(session.member.role, "network.respond");

  const [{ data: received }, { data: sent }] = await Promise.all([
    supabase.from("verification_requests").select("*").eq("target_org_id", org).order("created_at", { ascending: false }),
    supabase.from("verification_requests").select("*").eq("requester_org_id", org).order("created_at", { ascending: false }).limit(10),
  ]);
  const orgIds = [...new Set([...(received ?? []).map((r) => r.requester_org_id), ...(sent ?? []).map((r) => r.target_org_id)])];
  const { data: orgs } = orgIds.length
    ? await createAdminClient().from("organizations").select("id, name").in("id", orgIds)
    : { data: [] as { id: string; name: string }[] };
  const nameOf = (id: string) => (orgs ?? []).find((o) => o.id === id)?.name ?? "Une entreprise";
  const pending = (received ?? []).filter((r) => r.status === "pending");
  const answered = (received ?? []).filter((r) => r.status !== "pending");

  return (
    <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
      <section className="space-y-4">
        <h2 className="flex items-center gap-2 font-semibold"><Inbox className="h-4 w-4 text-slate-400" /> À traiter ({pending.length})</h2>
        {pending.map((r) => {
          const ctx = (r.context ?? {}) as Record<string, string>;
          return (
            <article key={r.id} className="rounded-3xl border-2 border-amber-200 bg-amber-50/40 p-5">
              <div className="flex items-center gap-3">
                <Avatar name={nameOf(r.requester_org_id)} />
                <div className="flex-1">
                  <p className="text-sm font-semibold">{nameOf(r.requester_org_id)} vous demande une confirmation</p>
                  <p className="flex items-center gap-1 text-xs text-slate-500"><Clock className="h-3 w-3" /> {smartTime(r.created_at)} · expire le {dateTime(r.expires_at)}</p>
                </div>
              </div>
              <p className="mt-4 text-lg font-medium text-slate-900">{r.question}</p>
              <dl className="mt-3 grid gap-2 rounded-2xl bg-white p-4 text-sm sm:grid-cols-2">
                {ctx.from && <Item k="Expéditeur du message">{ctx.from}</Item>}
                {ctx.subject && <Item k="Objet">{ctx.subject}</Item>}
                {ctx.received_at && <Item k="Reçu le">{dateTime(ctx.received_at)}</Item>}
                {ctx.amount && <Item k="Montant">{ctx.amount}</Item>}
                {ctx.iban_country && <Item k="Compte bancaire indiqué">Banque en {ctx.iban_country}{ctx.bank ? ` (${ctx.bank})` : ""}</Item>}
              </dl>

              {canRespond ? (
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  <div className="rounded-2xl bg-white p-4 ring-1 ring-red-200">
                    <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-red-700"><XCircle className="h-4 w-4" /> Ce n&apos;est pas nous</p>
                    <ActionForm action={respondToVerification} submit="Démentir et signaler" submitClassName="bg-red-600 hover:bg-red-700" hidden={{ requestId: r.id, verdict: "denied" }}>
                      <input name="note" maxLength={500} placeholder="Commentaire (optionnel)" className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                    </ActionForm>
                  </div>
                  <div className="rounded-2xl bg-white p-4 ring-1 ring-emerald-200">
                    <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-emerald-700"><CheckCircle2 className="h-4 w-4" /> C&apos;est bien nous</p>
                    <ActionForm action={respondToVerification} submit="Confirmer" submitClassName="bg-emerald-600 hover:bg-emerald-700" hidden={{ requestId: r.id, verdict: "confirmed" }}>
                      {ctx.iban_last4 && (
                        <label className="block text-xs text-slate-600">
                          Par sécurité, saisissez les 4 derniers caractères de VOTRE nouvel IBAN :
                          <input name="ibanLast4" required maxLength={4} className="mt-1 w-28 rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm uppercase tracking-widest" />
                        </label>
                      )}
                    </ActionForm>
                  </div>
                </div>
              ) : (
                <p className="mt-4 text-sm text-slate-500">Seuls les administrateurs, responsables et comptables peuvent répondre.</p>
              )}
            </article>
          );
        })}
        {!pending.length && (
          <p className="flex items-center gap-2 rounded-3xl bg-emerald-50 px-5 py-6 text-sm text-emerald-800">
            <CheckCircle2 className="h-5 w-5" /> Aucune demande en attente.
          </p>
        )}

        {answered.length > 0 && (
          <>
            <h2 className="pt-2 font-semibold text-slate-700">Déjà traitées</h2>
            <ul className="divide-y divide-slate-100 rounded-3xl border border-slate-200 px-5">
              {answered.map((r) => (
                <li key={r.id} className="flex items-center gap-3 py-3 text-sm">
                  <Avatar name={nameOf(r.requester_org_id)} size="sm" />
                  <p className="min-w-0 flex-1 truncate">{r.question}</p>
                  <Badge tone={STATUS[r.status as keyof typeof STATUS].tone}>{STATUS[r.status as keyof typeof STATUS].label}</Badge>
                  <span className="text-xs text-slate-400">{smartTime(r.responded_at ?? r.created_at)}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <aside className="space-y-4">
        <div className="rounded-3xl bg-surface-2/70 p-5 text-sm text-slate-600">
          <p className="mb-2 flex items-center gap-2 font-semibold text-slate-800"><ShieldAlert className="h-4 w-4 text-brand-600" /> Pourquoi ces demandes ?</p>
          <p>Vos clients reçoivent parfois des mails à votre nom qui demandent un paiement ou un changement de RIB. Avant d&apos;agir, ils vous demandent ici si c&apos;est bien vous.</p>
          <p className="mt-2">Si vous démentez, la fraude est signalée et vous êtes prévenu qu&apos;on usurpe votre identité.</p>
        </div>
        <section className="rounded-3xl border border-slate-200 p-5">
          <h2 className="mb-3 flex items-center gap-2 font-semibold"><Send className="h-4 w-4 text-slate-400" /> Mes demandes envoyées</h2>
          <ul className="space-y-2">
            {(sent ?? []).map((r) => (
              <li key={r.id} className="flex items-center gap-2 text-sm">
                <span className="min-w-0 flex-1 truncate">{nameOf(r.target_org_id)}</span>
                <Badge tone={STATUS[r.status as keyof typeof STATUS].tone}>{STATUS[r.status as keyof typeof STATUS].label}</Badge>
              </li>
            ))}
            {!sent?.length && <li className="text-sm text-slate-500">Aucune demande envoyée.</li>}
          </ul>
        </section>
      </aside>
    </div>
  );
}

function Item({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-slate-500">{k}</dt>
      <dd className="break-words font-medium text-slate-800">{children}</dd>
    </div>
  );
}
