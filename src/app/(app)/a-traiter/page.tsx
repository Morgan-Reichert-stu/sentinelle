import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Ban, Briefcase, CheckCircle2, Clock, EyeOff, Inbox, Landmark, Mail, Megaphone, Radar, ShieldAlert, UserX } from "lucide-react";
import { getSession } from "@/core/auth/session";
import { can } from "@/core/auth/permissions";
import { getInbox, type InboxItem, type InboxKind } from "@/core/inbox";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { smartTime } from "@/lib/format";
import { cn } from "@/components/ui";
import { LEVEL_META, type Level } from "@/components/security/risk";
import { AlertDetail } from "@/components/inbox/alert-detail";
import { GatedForm } from "@/components/approval/gated-form";
import { AlertActionBar } from "@/components/mobile/alert-action-bar";
import { RequestCard } from "@/components/network/request-card";
import { LevelBadge, LevelProgress } from "@/components/network/level-badge";
import { markNotificationHandled } from "../reseau/actions";
import { handleLookalike, handleRibChange } from "../protection/actions";
import { respondToPartner } from "../portefeuille/actions";
import { dismissBroadcast } from "./actions";
import { PARTNER_KINDS, isPartnerKind } from "@/core/partners/portfolio";
import { maskIban } from "@/lib/iban";

export const metadata: Metadata = { title: "À traiter" };

const FILTERS: { id: "all" | "mine" | InboxKind; label: string }[] = [
  { id: "mine", label: "Pour moi" },
  { id: "all", label: "Tout" },
  { id: "alert", label: "Alertes" },
  { id: "request", label: "Demandes" },
  { id: "task", label: "Tâches" },
];

const KIND_META: Record<InboxKind, { label: string; icon: typeof Mail; chip: string }> = {
  alert: { label: "Alerte", icon: ShieldAlert, chip: "bg-red-50 text-red-700" },
  request: { label: "Demande d'un client", icon: Mail, chip: "bg-amber-50 text-amber-800" },
  impersonation: { label: "Usurpation", icon: UserX, chip: "bg-red-50 text-red-700" },
  lookalike: { label: "Domaine sosie", icon: Radar, chip: "bg-amber-50 text-amber-800" },
  certified_change: { label: "Changement certifié", icon: Landmark, chip: "bg-emerald-50 text-emerald-700" },
  task: { label: "Mise en route", icon: BadgeCheck, chip: "bg-brand-50 text-brand-700" },
  partner: { label: "Partenaire", icon: Briefcase, chip: "bg-violet-50 text-violet-700" },
  network_broadcast: { label: "Alerte réseau", icon: Megaphone, chip: "bg-orange-50 text-orange-700" },
};

/**
 * À TRAITER — la seule boîte de réception de la console.
 * À gauche : tout ce qui demande une action, le plus urgent en premier.
 * À droite : l'élément sélectionné, avec son action principale.
 */
export default async function InboxPage({ searchParams }: { searchParams: Promise<{ f?: string; item?: string }> }) {
  const { f = "all", item } = await searchParams;
  const session = await getSession();
  const { items, pending } = await getInbox(session);

  const matches = (i: InboxItem, id: string) => id === "all" || (id === "mine" && i.forMe) || i.kind === id || (id === "alert" && (i.kind === "impersonation" || i.kind === "network_broadcast"));
  const visible = items.filter((i) => matches(i, f));
  const selected = visible.find((i) => i.key === item) ?? (item ? items.find((i) => i.key === item) : visible[0]);
  const hrefFor = (i: InboxItem) => `/a-traiter?${new URLSearchParams({ f, item: i.key })}`;
  const countFor = (id: string) => items.filter((i) => matches(i, id)).length;

  return (
    <div className="flex min-h-full md:h-full md:min-h-0">
      {/* Liste */}
      <section className={cn("flex w-full flex-col border-slate-100 md:min-h-0 md:w-[360px] md:border-r md:shrink-0 xl:w-[400px]", item && selected && "hidden md:flex")}>
        <div className="px-5 pb-3 pt-5">
          <h1 className="text-2xl font-semibold">À traiter</h1>
          <p className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-500">
            <span>{items.length ? "Le plus urgent en premier." : "Tout est à jour."}</span>
            <a download href="/api/evidence/journal?days=90" className="text-xs font-medium text-slate-500 underline underline-offset-2 hover:text-slate-900" title="Toutes les alertes des 90 derniers jours, pour l'assureur, l'expert-comptable ou une plainte">Exporter le journal (CSV)</a>
          </p>
          <Link href="/a-traiter/rib-recu" className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200">
            <Landmark className="size-3.5" /> RIB reçu par téléphone ou courrier
          </Link>
        </div>
        <nav className="flex flex-wrap gap-1.5 px-4 pb-3" aria-label="Filtrer">
          {FILTERS.map((x) => (
            <Link
              key={x.id}
              href={`/a-traiter?f=${x.id}`}
              aria-current={f === x.id ? "page" : undefined}
              className={cn(
                "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full py-1 pl-3 pr-1.5 text-xs font-medium transition",
                f === x.id ? "bg-brand-600 text-white" : "bg-surface-2 text-slate-600 hover:bg-brand-50",
              )}
            >
              {x.label}
              <span className={cn("min-w-5 rounded-full px-1.5 text-center text-[11px] tabular-nums", f === x.id ? "bg-white/20" : "bg-white text-slate-500")}>{countFor(x.id)}</span>
            </Link>
          ))}
        </nav>
        <ul className="stagger px-2 md:min-h-0 md:flex-1 md:overflow-y-auto">
          {visible.map((i) => {
            const meta = KIND_META[i.kind];
            const Icon = i.kind === "alert" && i.level ? LEVEL_META[i.level as Level].icon : meta.icon;
            const chip = i.kind === "alert" && i.level ? LEVEL_META[i.level as Level].chip : meta.chip;
            const active = selected?.key === i.key;
            return (
              <li key={i.key}>
                <Link href={hrefFor(i)} className={cn("mb-1 flex gap-3 rounded-2xl px-3 py-3 transition", active ? "bg-select" : "hover:bg-surface-2")}>
                  <span className={cn("mt-0.5 h-fit rounded-xl p-2", chip)}><Icon className="h-4 w-4" /></span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2">
                      <p className="flex-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
                        {i.kind === "alert" && i.level ? LEVEL_META[i.level as Level].label : meta.label}
                      </p>
                      {i.forMe && i.kind !== "task" && f !== "mine" && (
                        <span className="shrink-0 rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700">Pour vous</span>
                      )}
                      {i.kind !== "task" && <span className="shrink-0 text-xs text-slate-400">{smartTime(i.createdAt)}</span>}
                    </div>
                    <p className="text-sm font-semibold leading-snug text-slate-900">{i.title}</p>
                    <p className="line-clamp-2 text-[13px] text-slate-500">{i.subtitle}</p>
                  </div>
                </Link>
              </li>
            );
          })}
          {!visible.length && (
            <li className="mx-3 mt-4 flex flex-col items-center rounded-3xl bg-emerald-50 px-6 py-10 text-center text-emerald-800">
              <CheckCircle2 className="mb-2 h-8 w-8" />
              <p className="font-semibold">Rien à traiter</p>
              <p className="text-sm opacity-80">Sentinelle veille en arrière-plan.</p>
            </li>
          )}
        </ul>

        {pending.length > 0 && (
          <div className="border-t border-slate-100 px-5 py-4">
            <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-400"><Clock className="h-3.5 w-3.5" /> En attente de réponse</p>
            <ul className="space-y-1.5">
              {pending.map((p) => (
                <li key={p.id}>
                  <Link href={p.alertId ? `/alerts/${p.alertId}` : "/reseau/demandes"} className="flex items-center gap-2 text-sm text-slate-600 hover:text-brand-700">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-amber-400" />
                    <span className="flex-1 truncate">Confirmation demandée à {p.partner}</span>
                    <span className="text-xs text-slate-400">{smartTime(p.createdAt)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Détail */}
      <section className={cn("min-w-0 flex-1 md:overflow-y-auto", !(item && selected) && "hidden md:block")}>
        {selected ? (
          <div className="mx-auto max-w-3xl px-6 py-6 xl:px-8">
            <Link href={`/a-traiter?f=${f}`} className="mb-3 inline-block rounded-full px-3 py-1.5 text-sm text-slate-600 hover:bg-surface-2 md:hidden">← Retour</Link>
            <Detail item={selected} session={session} returnTo={hrefFor(selected)} />
          </div>
        ) : (
          <div className="flex h-full flex-col items-center justify-center text-slate-400">
            <Inbox className="mb-3 h-12 w-12" strokeWidth={1.2} />
            <p className="text-sm">Sélectionnez un élément</p>
          </div>
        )}
      </section>
    </div>
  );
}

async function Detail({ item, session, returnTo }: { item: InboxItem; session: Awaited<ReturnType<typeof getSession>>; returnTo: string }) {
  if (item.kind === "alert") {
    return (
      <>
        <h2 className="mb-5 text-xl font-semibold text-slate-900">{item.title}</h2>
        <div key={item.key} className="enter pb-24 md:pb-0">
          <AlertDetail alertId={item.id} returnTo={returnTo} />
        </div>
        <AlertActionBar alertId={item.id} returnTo={returnTo} />
      </>
    );
  }

  if (item.kind === "request") {
    const supabase = await createClient();
    const { data: r } = await supabase.from("verification_requests").select("*").eq("id", item.id).single();
    if (!r) return null;
    const { data: org } = await createAdminClient().from("organizations").select("name").eq("id", r.requester_org_id).single();
    return (
      <>
        <RequestCard r={r} requesterName={org?.name ?? "Un client"} canRespond={can(session.member.role, "network.respond")} />
        <p className="mt-4 rounded-2xl bg-surface-2/70 p-4 text-sm text-slate-600">
          Un client a reçu un message à votre nom et vous demande si c&apos;est bien vous avant d&apos;agir. Si vous démentez, la fraude est signalée et vous êtes prévenu de l&apos;usurpation.
        </p>
      </>
    );
  }

  if (item.kind === "impersonation") {
    return (
      <div className="rounded-3xl border-2 border-red-200 bg-red-50 p-6 text-red-900">
        <p className="flex items-center gap-2 text-lg font-semibold"><UserX className="h-5 w-5" /> {item.title}</p>
        <p className="mt-2 text-sm">{item.subtitle}</p>
        <div className="mt-5 rounded-2xl bg-white p-4 text-sm text-slate-700">
          <p className="font-semibold text-slate-900">Ce que nous vous conseillons</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Prévenez vos autres clients qu&apos;un faux message circule à votre nom.</li>
            <li>Rappelez dans votre signature que vous ne changez jamais de RIB par simple mail.</li>
            <li>Vérifiez que vos coordonnées certifiées sont à jour dans Mon entreprise.</li>
          </ul>
        </div>
        <form action={markNotificationHandled} className="mt-5">
          <input type="hidden" name="id" value={item.id} />
          <button className="rounded-full bg-red-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-red-700">C&apos;est noté</button>
        </form>
      </div>
    );
  }

  if (item.kind === "network_broadcast") {
    const supabase = await createClient();
    const { data: b } = await supabase.from("network_broadcasts").select("*").eq("id", item.id).single();
    if (!b) return null;
    const ids = (Array.isArray(b.identifiers_masked) ? b.identifiers_masked : []) as { kind: string; display: string; role: string }[];
    const fraud = ids.filter((i) => i.role === "fraud");
    const certified = ids.find((i) => i.role === "certified");
    const KIND_TXT: Record<string, string> = { iban: "IBAN frauduleux", domain: "Domaine à éviter", email: "Adresse à éviter" };
    return (
      <div className="space-y-4">
        <div className="rounded-3xl border-2 border-orange-200 bg-orange-50 p-6 text-orange-950">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-orange-700"><Megaphone className="size-4" /> Alerte réseau</p>
          <h2 className="mt-1 text-xl font-semibold">{b.title}</h2>
          <div className="mt-3 space-y-2 text-sm">
            {b.body.split("\n").map((line, n) => (
              <p key={n} className={line.startsWith("Attention") ? "font-semibold text-red-800" : undefined}>{line}</p>
            ))}
          </div>
          {(fraud.length > 0 || certified) && (
            <dl className="mt-4 grid gap-3 rounded-2xl bg-white p-4 text-sm text-foreground sm:grid-cols-2">
              {fraud.map((i) => (
                <div key={`${i.kind}:${i.display}`}>
                  <dt className="text-xs text-muted-foreground">{KIND_TXT[i.kind] ?? "Identifiant"}</dt>
                  <dd className="font-mono font-semibold text-red-700">{i.display}</dd>
                </div>
              ))}
              {certified && (
                <div>
                  <dt className="text-xs text-muted-foreground">Seul IBAN certifié</dt>
                  <dd className="flex items-center gap-1.5 font-mono font-semibold text-emerald-700"><BadgeCheck className="size-4" /> {certified.display}</dd>
                </div>
              )}
            </dl>
          )}
          <div className="mt-5 flex flex-wrap gap-2">
            {b.counterparty_id && (
              <Link href={`/partenaires?id=${b.counterparty_id}`} className="inline-flex items-center gap-1.5 rounded-full bg-brand-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-700">
                Voir la fiche du partenaire <ArrowRight className="size-4" />
              </Link>
            )}
            <form action={dismissBroadcast}>
              <input type="hidden" name="id" value={b.id} />
              <button className="rounded-full bg-white px-5 py-2.5 text-sm font-medium text-orange-900 ring-1 ring-orange-200 hover:bg-orange-100">C&apos;est noté</button>
            </form>
          </div>
        </div>
        <p className="flex items-start gap-2 rounded-2xl bg-surface-2/70 p-4 text-sm text-slate-600">
          <EyeOff className="mt-0.5 size-4 shrink-0" />
          Une entreprise du réseau a vu passer cette fraude. Sentinelle ne révèle jamais qui l&apos;a signalée ni ses données : seuls les éléments utiles pour vous protéger sont partagés, masqués.
        </p>
      </div>
    );
  }

  if (item.kind === "lookalike") {
    const supabase = await createClient();
    const { data: h } = await supabase.from("domain_watch").select("*").eq("id", item.id).single();
    if (!h) return null;
    const btn = (action: string, label: React.ReactNode, cls: string) => (
      <form action={handleLookalike}>
        <input type="hidden" name="id" value={h.id} />
        <input type="hidden" name="action" value={action} />
        <input type="hidden" name="returnTo" value="/a-traiter" />
        <button className={cls}>{label}</button>
      </form>
    );
    return (
      <div className="rounded-2xl border-2 border-amber-200 bg-amber-50 p-6 text-amber-950">
        <p className="flex items-center gap-2 text-lg font-semibold"><Radar className="size-5" /> Un domaine imite le vôtre</p>
        <p className="mt-3 font-mono text-xl font-semibold">{h.lookalike_domain}</p>
        <p className="mt-1 text-sm">{h.technique} à partir de <span className="font-mono">{h.watched_domain}</span>. Un fraudeur peut s&apos;en servir pour écrire à vos clients en se faisant passer pour vous.</p>
        <div className="mt-5 flex flex-wrap gap-2">
          {!h.clients_warned && btn("warn", <><Megaphone className="size-4" /> Prévenir mes partenaires</>, "inline-flex items-center gap-1.5 rounded-full bg-brand-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-700")}
          {btn("report", <><Ban className="size-4" /> Signaler à la base de menaces</>, "inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-red-700 ring-1 ring-red-200 hover:bg-red-50")}
          {btn("dismiss", "C'est à nous / ignorer", "rounded-full px-4 py-2.5 text-sm text-amber-900 hover:bg-amber-100")}
        </div>
        {h.clients_warned && <p className="mt-3 text-sm font-medium">✓ Vos partenaires ont été prévenus.</p>}
      </div>
    );
  }

  if (item.kind === "partner") {
    const admin = createAdminClient();
    const { data: row } = await admin.from("partner_portfolios").select("id, partner_org_id, attest_identity, attest_iban, attest_iban_bank, client_org_id").eq("id", item.id).single();
    if (!row || row.client_org_id !== session.organization.id) return null;
    const { data: p } = await admin.from("organizations").select("name, kind, partner_status, partner_registration").eq("id", row.partner_org_id).single();
    const K = p && isPartnerKind(p.kind) ? PARTNER_KINDS[p.kind] : PARTNER_KINDS.accountant;
    const canAnswer = can(session.member.role, "settings.manage");
    return (
      <div className="space-y-4">
        <div className="rounded-3xl border border-violet-200 bg-violet-50/40 p-6">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-violet-700"><Briefcase className="h-4 w-4" /> {K.label}</p>
          <h2 className="mt-1 text-xl font-semibold">{p?.name} souhaite suivre votre protection</h2>
          {p?.partner_status === "approved" && (
            <p className="mt-1 flex items-center gap-1.5 text-sm text-emerald-700"><BadgeCheck className="h-4 w-4" /> Partenaire agréé · {K.registry} n° {p.partner_registration}</p>
          )}
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl bg-white p-4 text-sm ring-1 ring-slate-200">
              <p className="mb-2 font-semibold text-emerald-800">Ce qu&apos;il verra</p>
              <ul className="space-y-1 text-slate-600">
                <li>Votre niveau de certification</li>
                <li>Votre score de résilience</li>
                <li>Le nombre d&apos;alertes ouvertes et leur gravité</li>
                <li>Vos liens avec ses autres clients</li>
              </ul>
            </div>
            <div className="rounded-2xl bg-white p-4 text-sm ring-1 ring-slate-200">
              <p className="mb-2 flex items-center gap-1.5 font-semibold text-slate-800"><EyeOff className="h-4 w-4" /> Ce qu&apos;il ne verra jamais</p>
              <ul className="space-y-1 text-slate-600">
                <li>Vos mails et leur contenu</li>
                <li>Vos coordonnées bancaires et montants</li>
                <li>Le détail de vos alertes et vos salariés</li>
              </ul>
            </div>
          </div>
          {row.attest_identity && (
            <p className="mt-4 rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
              <span className="font-semibold">Bonus :</span> {p?.name} atteste {K.attests}
              {row.attest_iban && ` (IBAN se terminant par ${row.attest_iban.slice(-4)})`}. En acceptant, ces preuves sont ajoutées à votre certification.
            </p>
          )}
          {canAnswer ? (
            <div className="mt-5 flex flex-wrap gap-2">
              <form action={respondToPartner}>
                <input type="hidden" name="id" value={row.id} />
                <input type="hidden" name="accept" value="true" />
                <button className="rounded-full bg-brand-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-700">Accepter</button>
              </form>
              <form action={respondToPartner}>
                <input type="hidden" name="id" value={row.id} />
                <input type="hidden" name="accept" value="false" />
                <button className="rounded-full px-5 py-2.5 text-sm font-medium text-slate-700 ring-1 ring-slate-300 hover:bg-white">Refuser</button>
              </form>
            </div>
          ) : (
            <p className="mt-4 text-sm text-slate-500">Seul un administrateur peut répondre.</p>
          )}
        </div>
        <p className="text-xs text-slate-500">Vous pourrez retirer cet accès à tout moment dans « Mon entreprise ».</p>
      </div>
    );
  }

  if (item.kind === "certified_change") {
    const supabase = await createClient();
    const { data: r } = await supabase.from("certified_change_receipts").select("id, certified_changes(organization_id, old_iban, new_iban, new_bank, created_at)").eq("id", item.id).single();
    const c = r?.certified_changes as { organization_id: string; old_iban: string | null; new_iban: string; new_bank: string | null; created_at: string } | null;
    if (!r || !c) return null;
    const { data: org } = await createAdminClient().from("organizations").select("name, certification_level").eq("id", c.organization_id).single();
    const act = (action: string, label: string, cls: string) => (
      <GatedForm action={handleRibChange} approval={action === "apply" ? "rib.apply" : undefined}>
        <input type="hidden" name="receiptId" value={r.id} />
        <input type="hidden" name="action" value={action} />
        <button className={cls}>{label}</button>
      </GatedForm>
    );
    return (
      <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50 p-6 text-emerald-950">
        <p className="flex items-center gap-2 text-lg font-semibold"><Landmark className="size-5" /> {org?.name} a changé de coordonnées bancaires</p>
        <p className="mt-1 text-sm">Changement <b>certifié</b> : le nouveau compte est prouvé par la banque de {org?.name} et publié depuis sa page certifiée. Il ne vient pas d&apos;un mail.</p>
        <dl className="mt-4 grid gap-3 rounded-xl bg-white p-4 text-sm text-foreground sm:grid-cols-2">
          <div><dt className="text-xs text-muted-foreground">Ancien IBAN</dt><dd className="font-mono line-through opacity-60">{c.old_iban ? maskIban(c.old_iban) : "—"}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Nouvel IBAN certifié</dt><dd className="font-mono font-semibold">{maskIban(c.new_iban)}{c.new_bank ? ` · ${c.new_bank}` : ""}</dd></div>
        </dl>
        <p className="mt-3 text-sm">
          Niveau de certification de {org?.name} : <b>{org?.certification_level ?? 0}/4</b>
          {(org?.certification_level ?? 0) >= 4 ? " — identité, domaine, IBAN et dirigeant vérifiés." : " — insuffisant pour appliquer ce changement : vérifiez par un contre-appel au numéro connu."}
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          {(org?.certification_level ?? 0) >= 4 && act("apply", "Mettre à jour ma fiche fournisseur", "rounded-full bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-700")}
          {act("dismiss", "Plus tard", "rounded-full px-4 py-2.5 text-sm hover:bg-emerald-100")}
        </div>
      </div>
    );
  }

  // Tâche : certification
  const supabase = await createClient();
  const { data: org } = await supabase.from("organizations").select("certification_level").eq("id", session.organization.id).single();
  const level = org?.certification_level ?? 0;
  return (
    <div className="rounded-2xl border border-brand-200 bg-brand-50/40 p-6">
      <p className="text-lg font-semibold text-slate-900">{item.title}</p>
      <p className="mt-1 text-sm text-slate-600">{item.subtitle}</p>
      <div className="mt-4 flex items-center gap-3"><LevelBadge level={level} /></div>
      <div className="mt-3 max-w-sm"><LevelProgress level={level} /></div>
      <Link href="/reseau/certification" className="mt-5 inline-flex items-center gap-2 rounded-full bg-brand-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-700">
        Continuer la certification <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  );
}
