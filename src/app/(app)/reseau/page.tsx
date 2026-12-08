import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertTriangle, ArrowRight, Bell, CheckCircle2, Circle, Mail } from "lucide-react";
import { getSession } from "@/core/auth/session";
import { AppealBlock } from "@/components/moderation/appeal-block";
import { LEVELS } from "@/core/network/levels";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { smartTime } from "@/lib/format";
import { Avatar, Badge, cn } from "@/components/ui";
import { LevelBadge, LevelProgress } from "@/components/network/level-badge";
import { markNotificationsRead } from "./actions";
import { revokePartner } from "../portefeuille/actions";
import { PARTNER_KINDS, partnersOf } from "@/core/partners/portfolio";
import { must } from "@/lib/supabase/query";

export const metadata: Metadata = { title: "Mon entreprise" };

export default async function NetworkPage({ searchParams }: { searchParams: Promise<{ invite?: string; joined?: string }> }) {
  const { invite, joined } = await searchParams;
  // Les invitations se font désormais depuis la fiche du partenaire
  if (invite) redirect(`/partenaires?id=${encodeURIComponent(invite)}&invite=1`);
  const session = await getSession();
  const supabase = await createClient();
  const org = session.organization.id;

  const [meRes, { data: relations }, { data: notifications }, { count: pending }, { data: changes }] = await Promise.all([
    supabase.from("organizations").select("name, certification_level, slug").eq("id", org).maybeSingle(),
    supabase.from("org_relationships").select("customer_org_id, created_at").eq("supplier_org_id", org).eq("status", "active").order("created_at", { ascending: false }),
    supabase.from("org_notifications").select("*").eq("organization_id", org).order("created_at", { ascending: false }).limit(8),
    supabase.from("verification_requests").select("*", { count: "exact", head: true }).eq("target_org_id", org).eq("status", "pending"),
    supabase.from("certified_changes").select("id, created_at").eq("organization_id", org).eq("status", "published").order("created_at", { ascending: false }),
  ]);

  // Le niveau de certification ne doit jamais retomber à 0 à cause d'une panne de base.
  const me = must(meRes, "mon entreprise");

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
      {session.sanction && <AppealBlock />}
      {joined && (
        <p className="flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4" /> Bienvenue dans le Réseau Sentinelle ! Certifiez votre page pour que vos partenaires vous fassent confiance.
        </p>
      )}

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-lg font-semibold text-slate-900">{me?.name}</p>
            <div className="mt-1"><LevelBadge level={level} /></div>
          </div>
          {level < 4 ? (
            <Link href="/reseau/certification" className="inline-flex items-center gap-1.5 rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-700">
              Passer au {next.short} <ArrowRight className="h-4 w-4" />
            </Link>
          ) : (
            <p className="text-sm text-slate-500">Certification maximale atteinte.</p>
          )}
        </div>
        <div className="mt-4"><LevelProgress level={level} /></div>
        <dl className="mt-5 grid grid-cols-3 gap-4 border-t border-slate-200 pt-4 text-sm">
          <div><dt className="text-slate-500">Clients reliés</dt><dd className="mt-0.5 text-lg font-semibold tabular-nums text-slate-900">{clients.length}</dd></div>
          <div><dt className="text-slate-500"><Link href="/a-traiter" className="hover:underline">Demandes à traiter</Link></dt><dd className={cn("mt-0.5 text-lg font-semibold tabular-nums", pending ? "text-red-700" : "text-slate-900")}>{pending ?? 0}</dd></div>
          <div><dt className="text-slate-500">RIB certifiés diffusés</dt><dd className="mt-0.5 text-lg font-semibold tabular-nums text-slate-900">{changes?.length ?? 0}{lastChange && <span className="ml-1.5 text-xs font-normal text-slate-500">dernier {smartTime(lastChange.created_at)}</span>}</dd></div>
        </dl>
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          {/* Ce que les partenaires voient */}
          <section className="rounded-xl border bg-card p-5">
            <div className="mb-1 flex items-center justify-between gap-3">
              <h2 className="font-semibold text-slate-900">Ce que vos partenaires voient de vous</h2>
              {me?.slug && <Link href={`/reseau/entreprises/${me.slug}`} className="text-sm font-medium text-brand-700 hover:underline">Voir ma page publique</Link>}
            </div>
            <p className="mb-4 text-sm text-slate-500">Chaque preuve rend vos mails et votre IBAN vérifiables.</p>
            <ul className="space-y-2">
              {LEVELS.slice(1).map((l) => {
                const done = l.level <= level;
                return (
                  <li key={l.level} className={cn("flex items-center gap-3 rounded-xl px-4 py-3 text-sm")}>
                    {done ? <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" /> : <Circle className="h-5 w-5 shrink-0 text-slate-300" />}
                    <div className="flex-1">
                      <p className="font-medium">{l.name}</p>
                      <p className="text-xs text-slate-500">{l.description}</p>
                    </div>
                    {done ? (
                      <Badge tone="green">Vérifié</Badge>
                    ) : l.level === level + 1 ? (
                      <Link href="/reseau/certification" className="inline-flex items-center gap-1 rounded-md bg-brand-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-700">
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
          <section className="rounded-xl border bg-card p-5">
            <h2 className="mb-1 font-semibold text-slate-900">Ils vous font confiance</h2>
            <p className="mb-3 text-sm text-slate-500">Ils reçoivent vos changements de RIB certifiés.</p>
            <ul className="divide-y divide-slate-100">
              {clients.map((r) => {
                const c = clientOf(r.customer_org_id);
                return (
                  <li key={r.customer_org_id} className="flex items-center gap-3 py-2.5 text-sm">
                    <Avatar name={c?.name ?? "?"} size="sm" />
                    <span className="flex-1 truncate font-medium">{c?.name}</span>
                    {c && <LevelBadge level={c.certification_level} />}
                    <span className="text-xs text-slate-500">depuis {smartTime(r.created_at)}</span>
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
          <section className="rounded-xl border bg-card p-5">
            <h2 className="mb-1 font-semibold text-slate-900">Vos partenaires de confiance</h2>
            <p className="mb-3 text-sm text-slate-500">Ils voient votre niveau de protection, jamais vos mails ni votre IBAN.</p>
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
                      <button className="rounded-md px-3 py-1 text-xs font-medium text-red-700 ring-1 ring-red-200 hover:bg-red-50">Retirer l&apos;accès</button>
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
        <section className="h-fit rounded-xl border bg-card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold text-slate-900">Notifications {unread > 0 && <span className="text-sm font-normal text-slate-500">({unread} non lue{unread > 1 ? "s" : ""})</span>}</h2>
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
                    "block rounded-xl px-3 py-2.5 text-sm transition",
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
