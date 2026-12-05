import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertTriangle, ArrowRight, Bell, Briefcase, CheckCircle2, Circle, Clock, Eye, Inbox, Landmark, Mail, Users } from "lucide-react";
import { getSession } from "@/core/auth/session";
import { LEVELS } from "@/core/network/levels";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { smartTime } from "@/lib/format";
import { Avatar, Badge, cn } from "@/components/ui";
import { LevelBadge, LevelProgress } from "@/components/network/level-badge";
import { markNotificationsRead } from "./actions";
import { revokePartner } from "../portefeuille/actions";
import { PARTNER_KINDS, partnersOf } from "@/core/partners/portfolio";

export const metadata: Metadata = { title: "Mon entreprise" };


export default async function NetworkPage({ searchParams }: { searchParams: Promise<{ invite?: string; joined?: string }> }) {
  const { invite, joined } = await searchParams;
  // Les invitations se font désormais depuis la fiche du partenaire
  if (invite) redirect(`/partenaires?id=${encodeURIComponent(invite)}&invite=1`);
  const session = await getSession();
  const supabase = await createClient();
  const org = session.organization.id;

  const [{ data: me }, { data: relations }, { data: notifications }, { count: pending }, { data: changes }] = await Promise.all([
    supabase.from("organizations").select("name, certification_level, slug").eq("id", org).single(),
    supabase.from("org_relationships").select("customer_org_id, created_at").eq("supplier_org_id", org).eq("status", "active").order("created_at", { ascending: false }),
    supabase.from("org_notifications").select("*").eq("organization_id", org).order("created_at", { ascending: false }).limit(8),
    supabase.from("verification_requests").select("*", { count: "exact", head: true }).eq("target_org_id", org).eq("status", "pending"),
    supabase.from("certified_changes").select("id, created_at").eq("organization_id", org).eq("status", "published").order("created_at", { ascending: false }),
  ]);

  // Clients qui s'appuient sur notre page (lecture système : nom et niveau seulement)
  const clients = relations ?? [];
  const { data: clientOrgs } = clients.length
    ? await createAdminClient().from("organizations").select("id, name, certification_level").in("id", clients.map((r) => r.customer_org_id))
    : { data: [] as { id: string; name: string; certification_level: number }[] };
  const clientOf = (id: string) => (clientOrgs ?? []).find((o) => o.id === id);

  const followers = await partnersOf(org);
  const level = me?.certification_level ?? 0;
  const next = LEVELS[Math.min(4, level + 1)];
  const unread = (notifications ?? []).filter((n) => !n.is_read).length;
  const lastChange = changes?.[0];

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
        <Stat icon={Users} label="Clients qui vous font confiance" value={String(clients.length)} hint="Ils vérifient vos mails et IBAN avec votre page" tone="green" />
        <Stat icon={Inbox} label="Demandes à traiter" value={String(pending ?? 0)} hint="Confirmations demandées par vos clients" href="/a-traiter" tone={pending ? "red" : "slate"} />
        <Stat
          icon={Landmark}
          label="Changements de RIB diffusés"
          value={String(changes?.length ?? 0)}
          hint={lastChange ? `Dernier : ${smartTime(lastChange.created_at)}` : "Prévenez tous vos clients en une fois"}
          href="/reseau/certification"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          {/* Ce que les partenaires voient */}
          <section className="rounded-2xl border bg-card p-5">
            <div className="mb-1 flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 font-semibold"><Eye className="h-4 w-4 text-slate-400" /> Ce que vos partenaires voient de vous</h2>
              {me?.slug && <Link href={`/reseau/entreprises/${me.slug}`} className="text-sm font-medium text-brand-700 hover:underline">Voir ma page publique</Link>}
            </div>
            <p className="mb-4 text-sm text-slate-500">Chaque preuve rend vos mails et vos coordonnées bancaires vérifiables par vos clients.</p>
            <ul className="space-y-2">
              {LEVELS.slice(1).map((l) => {
                const done = l.level <= level;
                return (
                  <li key={l.level} className={cn("flex items-center gap-3 rounded-2xl px-4 py-3 text-sm", done ? "bg-emerald-50/60" : "bg-surface-2/60")}>
                    {done ? <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" /> : <Circle className="h-5 w-5 shrink-0 text-slate-300" />}
                    <div className="flex-1">
                      <p className="font-medium">{l.name}</p>
                      <p className="text-xs text-slate-500">{l.description}</p>
                    </div>
                    {done ? (
                      <Badge tone="green">Vérifié</Badge>
                    ) : l.level === level + 1 ? (
                      <Link href="/reseau/certification" className="inline-flex items-center gap-1 rounded-full bg-brand-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-700">
                        Faire maintenant <ArrowRight className="h-3 w-3" />
                      </Link>
                    ) : (
                      <span className="text-xs text-slate-400">Ensuite</span>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Mes clients */}
          <section className="rounded-2xl border bg-card p-5">
            <h2 className="mb-1 flex items-center gap-2 font-semibold"><Users className="h-4 w-4 text-slate-400" /> Ils vous font confiance</h2>
            <p className="mb-3 text-sm text-slate-500">Ces clients ont relié votre page à leur fiche fournisseur. Ils reçoivent vos changements de RIB certifiés et peuvent vous demander confirmation.</p>
            <ul className="divide-y divide-slate-100">
              {clients.map((r) => {
                const c = clientOf(r.customer_org_id);
                return (
                  <li key={r.customer_org_id} className="flex items-center gap-3 py-2.5 text-sm">
                    <Avatar name={c?.name ?? "?"} size="sm" />
                    <span className="flex-1 truncate font-medium">{c?.name}</span>
                    {c && <LevelBadge level={c.certification_level} />}
                    <span className="flex items-center gap-1 text-xs text-slate-400"><Clock className="h-3 w-3" /> depuis {smartTime(r.created_at)}</span>
                  </li>
                );
              })}
              {!clients.length && (
                <li className="py-3 text-sm text-slate-500">
                  Aucun client ne vous a encore relié à sa fiche. Partagez votre page : vos clients vous retrouvent par nom, SIREN ou domaine.
                </li>
              )}
            </ul>
          </section>

          {/* Partenaires qui suivent la protection (cabinet, assureur, banque) */}
          <section className="rounded-2xl border bg-card p-5">
            <h2 className="mb-1 flex items-center gap-2 font-semibold"><Briefcase className="h-4 w-4 text-slate-400" /> Vos partenaires de confiance</h2>
            <p className="mb-3 text-sm text-slate-500">Votre expert-comptable, votre assureur ou votre banque voient votre niveau de protection et le nombre d&apos;alertes, jamais vos mails ni vos coordonnées bancaires.</p>
            <ul className="divide-y divide-slate-100">
              {followers.map((f) => (
                <li key={f.id} className="flex flex-wrap items-center gap-3 py-2.5 text-sm">
                  <Avatar name={f.name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{f.name}</p>
                    <p className="text-xs text-slate-500">{PARTNER_KINDS[f.kind]?.label ?? "Partenaire"}{f.attested ? " · a attesté vos données" : ""}</p>
                  </div>
                  {f.status === "active" ? (
                    <form action={revokePartner}>
                      <input type="hidden" name="id" value={f.id} />
                      <button className="rounded-full px-3 py-1 text-xs font-medium text-red-700 ring-1 ring-red-200 hover:bg-red-50">Retirer l&apos;accès</button>
                    </form>
                  ) : (
                    <Link href="/a-traiter" className="text-xs font-medium text-brand-700 hover:underline">Répondre à sa demande</Link>
                  )}
                </li>
              ))}
              {!followers.length && <li className="py-3 text-sm text-slate-500">Aucun partenaire ne suit votre protection.</li>}
            </ul>
          </section>
        </div>

        {/* Notifications */}
        <section className="h-fit rounded-2xl border bg-card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-semibold"><Bell className="h-4 w-4 text-slate-400" /> Notifications {unread > 0 && <span className="rounded-full bg-red-500 px-1.5 text-xs font-bold text-white">{unread}</span>}</h2>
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
    <Link href={href} className="flex flex-col rounded-2xl border bg-card p-5 transition hover:border-brand-200 hover:shadow-soft">{body}</Link>
  ) : (
    <div className="flex flex-col rounded-2xl border bg-card p-5">{body}</div>
  );
}
