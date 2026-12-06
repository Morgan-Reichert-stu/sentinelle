import type { Metadata } from "next";
import { ArrowRight, BellRing, Check, Globe, Database, Eye, Lock, Mail, MessageSquare, RefreshCw, ShieldCheck, Sparkles, Undo2 } from "lucide-react";
import { getSession } from "@/core/auth/session";
import { createClient } from "@/lib/supabase/server";
import { BrandLogo, type BrandName } from "@/components/brand-logo";
import { LogoMark } from "@/components/logo";
import { Badge, cn, type Tone } from "@/components/ui";
import { ConnectButton, type ConnectorKind } from "./connect-wizard";
import { disconnectDemo } from "./actions";
import { GmailCard } from "./gmail-card";
import { can } from "@/core/auth/permissions";
import { getSimpleMode } from "@/core/simple-mode";

export const metadata: Metadata = { title: "Connecteurs" };

/**
 * PAGE CONNECTEURS (démo) : montre comment Sentinelle se branche sur les outils
 * existants de la PME, en lecture seule. Les connecteurs "Démo" sont alimentés
 * par les apps intégrées ; les autres sont la feuille de route.
 */
type Status = "demo" | "available" | "soon";
type Connector = { name: string; initials: string; tone: Tone; brands?: BrandName[]; own?: boolean; data: string; status: Status; kind?: ConnectorKind; source?: "emails" | "calendar_events" | "counterparties" | "bank_transactions" | "invoices" };

const CATEGORIES: { title: string; description: string; items: Connector[] }[] = [
  {
    title: "Messagerie",
    description: "Là où arrivent les tentatives de fraude.",
    items: [
      { name: "Messagerie Sentinelle", initials: "S", tone: "blue", own: true, data: "Mails entrants, expéditeurs, en-têtes", status: "demo", source: "emails" },
      { name: "Microsoft 365 / Outlook", kind: "mail", initials: "M", tone: "blue", brands: ["microsoft-icon"], data: "Mails entrants en temps réel (Microsoft Graph)", status: "available" },
      { name: "Google Workspace / Gmail", kind: "mail", initials: "G", tone: "red", brands: ["google-gmail"], data: "Mails entrants en temps réel (Gmail API)", status: "available" },
    ],
  },
  {
    title: "Agenda & RH",
    description: "Pour savoir qui est absent ou en déplacement.",
    items: [
      { name: "Agenda Sentinelle", initials: "S", tone: "blue", own: true, data: "Réunions, absences, déplacements", status: "demo", source: "calendar_events" },
      { name: "Outlook / Google Agenda", kind: "calendar", initials: "A", tone: "teal", brands: ["microsoft-icon", "google-calendar"], data: "Agendas de l'équipe", status: "available" },
      { name: "Lucca, PayFit, Factorial", kind: "hr", initials: "RH", tone: "violet", brands: ["lucca", "payfit", "factorial"], data: "Congés et absences validés", status: "soon" },
    ],
  },
  {
    title: "CRM & contacts",
    description: "Pour connaître vos interlocuteurs de confiance.",
    items: [
      { name: "Contacts Sentinelle", initials: "S", tone: "blue", own: true, data: "Tiers, interlocuteurs, numéros vérifiés", status: "demo", source: "counterparties" },
      { name: "HubSpot, Salesforce, Pipedrive", kind: "crm", initials: "CRM", tone: "orange", brands: ["hubspot", "salesforce", "pipedrive"], data: "Entreprises et contacts", status: "soon" },
      { name: "Sellsy, Axonaut", kind: "crm", initials: "FR", tone: "pink", brands: ["sellsy", "axonaut"], data: "Clients et fournisseurs", status: "soon" },
    ],
  },
  {
    title: "Banque & comptabilité",
    description: "Pour connaître vos habitudes de paiement et vos IBAN.",
    items: [
      { name: "Banque Sentinelle", initials: "S", tone: "blue", own: true, data: "Relevé, virements, IBAN", status: "demo", source: "bank_transactions" },
      { name: "Open banking (DSP2)", kind: "bank", initials: "€", tone: "green", data: "Opérations de toutes vos banques, en lecture seule", status: "available" },
      { name: "Pennylane, Sage, Cegid, EBP, Odoo", kind: "accounting", initials: "C", tone: "amber", brands: ["pennylane", "sage", "cegid", "ebp", "odoo"], data: "Fournisseurs, factures, IBAN", status: "soon" },
      { name: "Import FEC / CSV / Excel", kind: "accounting", initials: "FEC", tone: "slate", data: "Reprise de l'historique comptable", status: "available" },
    ],
  },
];

const SURFACES = [
  { icon: Mail, brand: "google-gmail" as BrandName, title: "Dans Outlook et Gmail", text: "Notre carte d'analyse s'affiche à côté du mail, via un complément officiel." },
  { icon: ShieldCheck, title: "Dans le mail lui-même", text: "Un bandeau « ⚠ Sentinelle » en tête des mails suspects, visible partout, même sur mobile." },
  { icon: Globe, brand: "chrome" as BrandName, title: "Sur votre banque en ligne", text: "L'extension navigateur signale un IBAN ou un virement à risque, sur n'importe quel site." },
  { icon: MessageSquare, brand: "slack-icon" as BrandName, title: "Dans Teams ou Slack", text: "Les alertes urgentes, avec les boutons « Rappeler », « Fraude » et « Légitime »." },
];

const STATUS: Record<Status, { label: string; tone: Tone }> = {
  demo: { label: "Connecté · démo", tone: "green" },
  available: { label: "Disponible", tone: "blue" },
  soon: { label: "Bientôt", tone: "slate" },
};

export default async function ConnectorsPage({ searchParams }: { searchParams: Promise<{ gmail?: string }> }) {
  const session = await getSession();
  const supabase = await createClient();
  const org = session.organization.id;
  const { simple } = await getSimpleMode();
  // Mode TPE : messagerie, banque et compta d'abord ; CRM et logiciel RH repliés
  const isAdvanced = (c: Connector) => c.kind === "crm" || c.kind === "hr";
  const ORDER = ["Messagerie", "Banque & comptabilité", "Agenda & RH", "CRM & contacts"];
  const categories = simple
    ? [...CATEGORIES].sort((a, b) => ORDER.indexOf(a.title) - ORDER.indexOf(b.title)).map((c) => ({ ...c, items: c.items.filter((i) => !isAdvanced(i)) })).filter((c) => c.items.length)
    : CATEGORIES;
  const others = simple ? CATEGORIES.flatMap((c) => c.items.filter(isAdvanced)) : [];
  const { data: integrations } = await supabase.from("integrations").select("provider, last_sync_at, settings").eq("organization_id", org).like("provider", "demo-%");
  const { data: gmailLink } = await supabase.from("integrations").select("status, last_sync_at, last_error, settings").eq("organization_id", org).eq("provider", "gmail").maybeSingle();
  const { gmail: gmailNotice } = await searchParams;
  const connected = new Map((integrations ?? []).map((i) => [i.provider.replace(/^demo-/, ""), i]));
  const tables = ["emails", "calendar_events", "counterparties", "bank_transactions", "invoices"] as const;
  const counts = Object.fromEntries(
    await Promise.all(
      tables.map(async (t) => {
        const { count } = await supabase.from(t).select("*", { count: "exact", head: true }).eq("organization_id", org);
        return [t, count ?? 0] as const;
      }),
    ),
  ) as Record<(typeof tables)[number], number>;
  const unit: Record<(typeof tables)[number], string> = {
    emails: "mails",
    calendar_events: "événements",
    counterparties: "tiers",
    bank_transactions: "opérations",
    invoices: "factures",
  };

  const renderCard = (c: Connector) => {
              const slug = slugify(c.name);
              const link = connected.get(slug);
              const st = link ? { label: "Connecté · démo", tone: "green" as Tone } : STATUS[c.status];
              return (
                <div key={c.name} className={cn("flex flex-col rounded-2xl border p-4 transition", c.status === "demo" || link ? "border-emerald-200 bg-emerald-50/30" : "border-slate-200")}>
                  <Logo initials={c.initials} tone={c.tone} brands={c.brands} own={c.own} />
                  <p className="mt-3 text-sm font-semibold text-slate-900">{c.name}</p>
                  <p className="text-xs text-slate-500">{c.data}</p>
                  <div className="mt-4 flex items-center justify-between gap-2">
                    <Badge tone={st.tone}>{st.label}</Badge>
                    {c.status === "demo" && c.source ? (
                      <span className="flex items-center gap-1 text-xs text-slate-500">
                        <RefreshCw className="h-3 w-3" /> {counts[c.source]} {unit[c.source]} synchronisés
                      </span>
                    ) : c.kind ? (
                      <ConnectButton provider={slug} name={c.name} kind={c.kind} connected={!!link} logos={c.brands?.map((b) => <BrandLogo key={b} name={b} className="h-5 w-5" />)} />
                    ) : null}
                  </div>
                  {link && (
                    <div className="mt-2 flex items-center justify-between gap-2 text-xs text-emerald-700">
                      <span className="flex items-center gap-1"><Check className="h-3 w-3" /> Synchronisé {link.last_sync_at ? new Date(link.last_sync_at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }) : ""}</span>
                      <form action={disconnectDemo}>
                        <input type="hidden" name="provider" value={slug} />
                        <button className="text-slate-500 underline-offset-2 hover:text-red-700 hover:underline">Déconnecter</button>
                      </form>
                    </div>
                  )}
                  {c.status === "demo" && (
                    <p className="mt-2 flex items-center gap-1 text-xs text-emerald-700"><Check className="h-3 w-3" /> Analyse en temps réel active</p>
                  )}
                </div>
              );
  };

  return (
    <div className="space-y-8 px-6 py-6 xl:px-8">
      <header>
        <h1 className="text-2xl font-semibold">Connecteurs</h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-500">
          Sentinelle se branche sur les outils que vous utilisez déjà. Rien à changer pour votre équipe : nous lisons, analysons et vous alertons là où vous travaillez.
        </p>
      </header>

      {/* Flux */}
      <section className="grid items-center gap-3 rounded-3xl bg-surface-2/70 p-5 md:grid-cols-[1fr_auto_1fr_auto_1fr]">
        <Step icon={Database} title="Vos outils" text="Messagerie, agenda, CRM, banque, compta" />
        <ArrowRight className="mx-auto hidden h-5 w-5 text-slate-400 md:block" />
        <Step icon={Sparkles} title="Sentinelle" text="Croise les données et enquête en arrière-plan" highlight />
        <ArrowRight className="mx-auto hidden h-5 w-5 text-slate-400 md:block" />
        <Step icon={BellRing} title="Vos alertes" text="Dans Outlook, Gmail, votre navigateur, Teams" />
      </section>

      {/* Garanties */}
      <section className="flex flex-wrap gap-2">
        {[
          [Eye, "Lecture seule"],
          [Lock, "Données chiffrées, hébergées en Europe"],
          [Undo2, "Révocable à tout moment"],
          [ShieldCheck, "Aucune action automatique"],
        ].map(([Icon, label]) => {
          const I = Icon as typeof Eye;
          return (
            <span key={label as string} className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800">
              <I className="h-3.5 w-3.5" /> {label as string}
            </span>
          );
        })}
      </section>

      <GmailCard
        link={gmailLink ? { status: gmailLink.status, last_sync_at: gmailLink.last_sync_at, last_error: gmailLink.last_error, account: ((gmailLink.settings ?? {}) as { account?: string }).account ?? null } : null}
        canManage={can(session.member.role, "settings.manage")}
        notice={gmailNotice}
      />

      {/* Catégories */}
      {categories.map((cat) => (
        <section key={cat.title}>
          <h2 className="text-base font-semibold text-slate-800">{cat.title}</h2>
          <p className="mb-3 text-sm text-slate-500">{cat.description}</p>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {cat.items.map((c) => renderCard(c))}
          </div>
        </section>
      ))}

      {others.length > 0 && (
        <details className="group rounded-2xl border bg-card">
          <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-4">
            <span className="flex-1">
              <span className="font-semibold text-slate-800">Autres connecteurs</span>
              <span className="block text-sm text-slate-500">CRM et logiciel RH : utiles aux structures plus grandes.</span>
            </span>
            <span className="text-sm text-slate-400 transition group-open:rotate-180">⌄</span>
          </summary>
          <div className="grid gap-3 border-t border-slate-100 p-5 sm:grid-cols-2 xl:grid-cols-4">{others.map((c) => renderCard(c))}</div>
        </details>
      )}

      {/* Où s'affichent les alertes */}
      <section>
        <h2 className="text-base font-semibold text-slate-800">Où s&apos;affichent les alertes</h2>
        <p className="mb-3 text-sm text-slate-500">Pas un outil de plus à ouvrir : l&apos;alerte vient à vous, au bon endroit, au bon moment.</p>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {SURFACES.map(({ icon: Icon, title, text, ...rest }) => (
            <div key={title} className="rounded-2xl border border-slate-200 p-4">
              <span className="inline-flex rounded-xl bg-brand-50 p-2 text-brand-600">
                {"brand" in rest && rest.brand ? <BrandLogo name={rest.brand} className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
              </span>
              <p className="mt-3 text-sm font-semibold">{title}</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">{text}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function Step({ icon: Icon, title, text, highlight }: { icon: typeof Mail; title: string; text: string; highlight?: boolean }) {
  return (
    <div className={cn("flex items-center gap-3 rounded-2xl p-4", highlight ? "bg-brand-600 text-white" : "bg-white")}>
      <span className={cn("rounded-xl p-2", highlight ? "bg-white/15" : "bg-brand-50 text-brand-600")}><Icon className="h-5 w-5" /></span>
      <div>
        <p className="text-sm font-semibold">{title}</p>
        <p className={cn("text-xs", highlight ? "text-brand-100" : "text-slate-500")}>{text}</p>
      </div>
    </div>
  );
}

const LOGO_TONES: Record<Tone, string> = {
  slate: "bg-slate-100 text-slate-700",
  green: "bg-emerald-100 text-emerald-700",
  amber: "bg-amber-100 text-amber-700",
  red: "bg-red-100 text-red-700",
  blue: "bg-brand-100 text-brand-700",
  violet: "bg-violet-100 text-violet-700",
  pink: "bg-pink-100 text-pink-700",
  teal: "bg-teal-100 text-teal-700",
  orange: "bg-orange-100 text-orange-700",
};

/** Logo officiel (simple-icons) quand il existe, sinon pastille à initiales. */
function Logo({ initials, tone, brands, own }: { initials: string; tone: Tone; brands?: BrandName[]; own?: boolean }) {
  if (own) {
    return (
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50">
        <LogoMark className="h-6" />
      </div>
    );
  }
  if (brands?.length) {
    return (
      <div className="flex flex-wrap gap-1.5">
        {brands.map((b) => (
          <div key={b} className="flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-soft ring-1 ring-slate-200">
            <BrandLogo name={b} className="h-5 w-5" />
          </div>
        ))}
      </div>
    );
  }
  return <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-bold", LOGO_TONES[tone])}>{initials}</div>;
}

const slugify = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
