import type { Metadata } from "next";
import { CheckCircle2, Inbox, Send, ShieldAlert } from "lucide-react";
import { getSession } from "@/core/auth/session";
import { can } from "@/core/auth/permissions";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { smartTime } from "@/lib/format";
import { Avatar, Badge } from "@/components/ui";
import { RequestCard } from "@/components/network/request-card";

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
    supabase.from("verification_requests").select("*, contacts(full_name)").eq("requester_org_id", org).order("created_at", { ascending: false }).limit(10),
  ]);
  const orgIds = [...new Set([...(received ?? []).map((r) => r.requester_org_id), ...(sent ?? []).map((r) => r.target_org_id)].filter((id): id is string => Boolean(id)))];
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
        {pending.map((r) => (
          <RequestCard key={r.id} r={r} requesterName={nameOf(r.requester_org_id)} canRespond={canRespond} />
        ))}
        {!pending.length && (
          <p className="flex items-center gap-2 rounded-3xl bg-emerald-50 px-5 py-6 text-sm text-emerald-800">
            <CheckCircle2 className="h-5 w-5" /> Aucune demande en attente.
          </p>
        )}

        {answered.length > 0 && (
          <>
            <h2 className="pt-2 font-semibold text-slate-700">Déjà traitées</h2>
            <ul className="divide-y divide-slate-100 rounded-2xl border bg-card px-5">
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
        <section className="rounded-2xl border bg-card p-5">
          <h2 className="mb-3 flex items-center gap-2 font-semibold"><Send className="h-4 w-4 text-slate-400" /> Mes demandes envoyées</h2>
          <ul className="space-y-2">
            {(sent ?? []).map((r) => (
              <li key={r.id} className="flex items-center gap-2 text-sm">
                <span className="min-w-0 flex-1 truncate">{r.target_org_id ? nameOf(r.target_org_id) : `${r.contacts?.full_name ?? "Contact"} (sans compte)`}</span>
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
