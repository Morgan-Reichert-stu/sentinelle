import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, ArrowRight, Bell, Building2, CheckCircle2, Clock, Inbox, Mail, Send, UserPlus, Users } from "lucide-react";
import { getSession } from "@/core/auth/session";
import { can } from "@/core/auth/permissions";
import { LEVELS } from "@/core/network/levels";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { smartTime } from "@/lib/format";
import { Avatar, Badge, cn } from "@/components/ui";
import { ActionForm } from "@/components/network/action-form";
import { LevelBadge, LevelProgress } from "@/components/network/level-badge";
import { invitePartner, markNotificationsRead } from "./actions";

export const metadata: Metadata = { title: "Réseau" };

const INVITE_STATUS: Record<string, { label: string; tone: "slate" | "blue" | "amber" | "green" }> = {
  sent: { label: "Invitation envoyée", tone: "slate" },
  opened: { label: "Invitation ouverte", tone: "amber" },
  joined: { label: "A rejoint le réseau", tone: "green" },
  expired: { label: "Expirée", tone: "slate" },
  cancelled: { label: "Annulée", tone: "slate" },
};

export default async function NetworkPage({ searchParams }: { searchParams: Promise<{ invite?: string; joined?: string }> }) {
  const { invite, joined } = await searchParams;
  const session = await getSession();
  const supabase = await createClient();
  const org = session.organization.id;

  const [{ data: me }, { data: suppliers }, { data: relations }, { data: invitations }, { data: notifications }, { count: pending }] = await Promise.all([
    supabase.from("organizations").select("name, certification_level, slug").eq("id", org).single(),
    supabase.from("counterparties").select("id, name, kind, contacts(full_name, email)").eq("organization_id", org).order("name"),
    supabase.from("org_relationships").select("customer_org_id, supplier_org_id, customer_counterparty_id, created_at").eq("status", "active"),
    supabase.from("network_invitations").select("id, counterparty_id, company_name, email, status, created_at").eq("inviter_org_id", org).order("created_at", { ascending: false }),
    supabase.from("org_notifications").select("*").eq("organization_id", org).order("created_at", { ascending: false }).limit(8),
    supabase.from("verification_requests").select("*", { count: "exact", head: true }).eq("target_org_id", org).eq("status", "pending"),
  ]);

  const rels = relations ?? [];
  const asCustomer = rels.filter((r) => r.customer_org_id === org);
  const asSupplier = rels.filter((r) => r.supplier_org_id === org);
  // Noms et niveaux des entreprises reliées (lecture système : uniquement ces champs)
  const partnerIds = [...new Set([...asCustomer.map((r) => r.supplier_org_id), ...asSupplier.map((r) => r.customer_org_id)])];
  const { data: partnerOrgs } = partnerIds.length
    ? await createAdminClient().from("organizations").select("id, name, certification_level, slug").in("id", partnerIds)
    : { data: [] as { id: string; name: string; certification_level: number; slug: string | null }[] };
  const partnerOf = (id: string) => (partnerOrgs ?? []).find((o) => o.id === id);

  const supplierList = (suppliers ?? []).filter((c) => c.kind === "supplier");
  const linked = (cpId: string) => asCustomer.find((r) => r.customer_counterparty_id === cpId);
  const lastInvite = (cpId: string) => (invitations ?? []).find((i) => i.counterparty_id === cpId);
  const coverage = supplierList.length ? Math.round((supplierList.filter((c) => linked(c.id)).length / supplierList.length) * 100) : 0;
  const level = me?.certification_level ?? 0;
  const next = LEVELS[Math.min(4, level + 1)];
  const unread = (notifications ?? []).filter((n) => !n.is_read).length;
  const inviteTarget = supplierList.find((c) => c.id === invite) ?? (suppliers ?? []).find((c) => c.id === invite);
  const canInvite = can(session.member.role, "network.invite");

  return (
    <div className="space-y-6">
      {joined && (
        <p className="flex items-center gap-2 rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4" /> Bienvenue dans le Réseau Sentinelle ! Certifiez votre page pour que vos partenaires vous fassent confiance.
        </p>
      )}

      <div className="grid gap-4 xl:grid-cols-[1.2fr_1fr_1fr_1fr]">
        {/* Ma page */}
        <div className="rounded-3xl bg-gradient-to-br from-brand-600 to-indigo-700 p-5 text-white">
          <p className="text-xs text-brand-100">Ma page entreprise</p>
          <p className="mt-1 text-lg font-semibold">{me?.name}</p>
          <div className="mt-2"><LevelBadge level={level} className="bg-white/15 text-white ring-white/30" /></div>
          <div className="mt-4 [&_span]:bg-white/25 [&_.bg-emerald-500]:bg-white"><LevelProgress level={level} /></div>
          {level < 4 ? (
            <Link href="/reseau/certification" className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-white hover:underline">
              Passer au {next.short} : {next.name.toLowerCase()} <ArrowRight className="h-4 w-4" />
            </Link>
          ) : (
            <p className="mt-4 text-sm text-brand-100">Certification maximale atteinte.</p>
          )}
        </div>
        <Stat icon={Users} label="Partenaires dans le réseau" value={String(partnerIds.length)} hint={`${asCustomer.length} fournisseur(s) · ${asSupplier.length} client(s)`} />
        <Stat icon={CheckCircle2} label="Fournisseurs couverts" value={`${coverage} %`} hint="Paiements vers des partenaires certifiés" tone="green" />
        <Stat icon={Inbox} label="Demandes à traiter" value={String(pending ?? 0)} hint="Confirmations demandées par vos clients" href="/reseau/demandes" tone={pending ? "red" : "slate"} />
      </div>

      {/* Invitation */}
      {inviteTarget && canInvite && (
        <section className="rounded-3xl border border-brand-200 bg-brand-50/40 p-5">
          <h2 className="flex items-center gap-2 font-semibold"><UserPlus className="h-4 w-4 text-brand-600" /> Inviter {inviteTarget.name} dans le réseau</h2>
          <p className="mb-4 text-sm text-slate-500">Il créera sa page entreprise en quelques minutes et pourra ensuite confirmer vos demandes sensibles.</p>
          <ActionForm action={invitePartner} submit="Envoyer l'invitation" hidden={{ counterpartyId: inviteTarget.id }}>
            <div className="grid gap-3 md:grid-cols-2">
              <label className="text-sm">
                <span className="mb-1.5 block font-medium text-slate-700">Email du contact</span>
                <input name="email" type="email" required defaultValue={inviteTarget.contacts[0]?.email ?? ""} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm" />
              </label>
              <label className="text-sm">
                <span className="mb-1.5 block font-medium text-slate-700">Message (optionnel)</span>
                <input
                  name="message"
                  maxLength={500}
                  defaultValue={`Bonjour, pour sécuriser nos échanges et nos paiements, ${session.organization.name} vous invite à certifier vos coordonnées sur le Réseau Sentinelle.`}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm"
                />
              </label>
            </div>
          </ActionForm>
        </section>
      )}

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        {/* Mes fournisseurs */}
        <section className="rounded-3xl border border-slate-200 p-5">
          <h2 className="mb-1 flex items-center gap-2 font-semibold"><Building2 className="h-4 w-4 text-slate-400" /> Mes fournisseurs</h2>
          <p className="mb-3 text-sm text-slate-500">Invitez vos fournisseurs : leurs mails et IBAN seront vérifiés automatiquement.</p>
          <ul className="divide-y divide-slate-100">
            {supplierList.map((c) => {
              const rel = linked(c.id);
              const p = rel ? partnerOf(rel.supplier_org_id) : null;
              const inv = lastInvite(c.id);
              return (
                <li key={c.id} className="flex items-center gap-3 py-2.5">
                  <Avatar name={c.name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{c.name}</p>
                    <p className="truncate text-xs text-slate-500">{c.contacts[0]?.full_name ?? "—"}</p>
                  </div>
                  {p ? (
                    <>
                      <LevelBadge level={p.certification_level} />
                      {p.slug && <Link href={`/reseau/entreprises/${p.slug}`} className="text-xs font-medium text-brand-600 hover:underline">Voir la page</Link>}
                    </>
                  ) : inv && inv.status !== "joined" ? (
                    <>
                      <Badge tone={INVITE_STATUS[inv.status].tone}>{INVITE_STATUS[inv.status].label}</Badge>
                      <span className="text-xs text-slate-400">{smartTime(inv.created_at)}</span>
                    </>
                  ) : canInvite ? (
                    <Link href={`/reseau?invite=${c.id}`} className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium text-brand-700 ring-1 ring-brand-200 hover:bg-brand-50">
                      <Send className="h-3 w-3" /> Inviter
                    </Link>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>

        <div className="space-y-6">
          {/* Notifications */}
          <section className="rounded-3xl border border-slate-200 p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-semibold"><Bell className="h-4 w-4 text-slate-400" /> Notifications {unread > 0 && <span className="rounded-full bg-red-500 px-1.5 text-[11px] font-bold text-white">{unread}</span>}</h2>
              {unread > 0 && (
                <form action={markNotificationsRead}>
                  <button className="text-xs font-medium text-brand-600 hover:underline">Tout marquer comme lu</button>
                </form>
              )}
            </div>
            <ul className="space-y-2">
              {(notifications ?? []).map((n) => (
                <li key={n.id}>
                  <Link
                    href={n.link ?? "/reseau"}
                    className={cn(
                      "block rounded-2xl px-3 py-2.5 text-sm transition",
                      n.kind === "impersonation" ? "bg-red-50 text-red-900 hover:bg-red-100" : n.is_read ? "hover:bg-surface-2" : "bg-brand-50/60 hover:bg-brand-50",
                    )}
                  >
                    <p className="flex items-start gap-2 font-medium">
                      {n.kind === "impersonation" ? <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> : n.kind === "verification" ? <Mail className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" /> : <Bell className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />}
                      <span className="flex-1">{n.title}</span>
                      <span className="shrink-0 text-xs font-normal opacity-60">{smartTime(n.created_at)}</span>
                    </p>
                    {n.body && <p className="ml-6 text-xs opacity-75">{n.body}</p>}
                  </Link>
                </li>
              ))}
              {!notifications?.length && <li className="text-sm text-slate-500">Aucune notification.</li>}
            </ul>
          </section>

          {/* Mes clients */}
          <section className="rounded-3xl border border-slate-200 p-5">
            <h2 className="mb-3 flex items-center gap-2 font-semibold"><Users className="h-4 w-4 text-slate-400" /> Mes clients dans le réseau</h2>
            <ul className="space-y-2">
              {asSupplier.map((r) => {
                const p = partnerOf(r.customer_org_id);
                return (
                  <li key={r.customer_org_id} className="flex items-center gap-3 text-sm">
                    <Avatar name={p?.name ?? "?"} size="sm" />
                    <span className="flex-1 truncate">{p?.name}</span>
                    <span className="flex items-center gap-1 text-xs text-slate-400"><Clock className="h-3 w-3" /> depuis {smartTime(r.created_at)}</span>
                  </li>
                );
              })}
              {!asSupplier.length && <li className="text-sm text-slate-500">Aucun client ne vous a encore relié à sa fiche.</li>}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}

function Stat({ icon: Icon, label, value, hint, href, tone = "blue" }: { icon: typeof Users; label: string; value: string; hint: string; href?: string; tone?: "blue" | "green" | "red" | "slate" }) {
  const tones = { blue: "bg-brand-50 text-brand-600", green: "bg-emerald-50 text-emerald-600", red: "bg-red-50 text-red-600", slate: "bg-slate-100 text-slate-500" };
  const body = (
    <>
      <span className={cn("w-fit rounded-xl p-2", tones[tone])}><Icon className="h-4 w-4" /></span>
      <p className="mt-3 text-2xl font-semibold tabular-nums">{value}</p>
      <p className="text-sm font-medium text-slate-700">{label}</p>
      <p className="text-xs text-slate-400">{hint}</p>
    </>
  );
  return href ? (
    <Link href={href} className="flex flex-col rounded-3xl border border-slate-200 p-5 transition hover:border-brand-200 hover:shadow-soft">{body}</Link>
  ) : (
    <div className="flex flex-col rounded-3xl border border-slate-200 p-5">{body}</div>
  );
}
