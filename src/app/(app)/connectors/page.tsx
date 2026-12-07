import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BellRing, Check, Globe, Database, Eye, Lock, Mail, MessageSquare, RefreshCw, ShieldCheck, ShieldHalf, Undo2 } from "lucide-react";
import { getSession } from "@/core/auth/session";
import { env } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { LogoMark } from "@/components/logo";
import { Badge, cn, type Tone } from "@/components/ui";
import { ConnectButton, type ConnectorKind } from "./connect-wizard";
import { disconnectDemo } from "./actions";
import { getSimpleMode } from "@/core/simple-mode";

export const metadata: Metadata = { title: "Connecteurs" };

/**
 * PAGE CONNECTEURS : comment Sentinelle se branche sur les outils existants de la PME, en lecture seule.
 * HONNÊTETÉ (pratiques commerciales) : rien n'est présenté comme « Disponible » s'il n'est pas réellement branché.
 *  - "demo"      : outils du bureau simulé, alimentés par l'instance de démonstration ;
 *  - "simulated" : parcours de connexion SIMULÉ (aucune connexion à l'outil), étiqueté « Démonstration » ;
 *  - "real"      : fonctionne vraiment (import de fichier) ;
 *  - "soon"      : feuille de route.
 * Hors DEMO_MODE (instance réelle), les connecteurs simulés deviennent « Bientôt » et les outils du bureau simulé disparaissent.
 * Pas de logo de marque : les noms en texte suffisent à indiquer l'outil, sans suggérer de partenariat.
 */
type Status = "demo" | "simulated" | "real" | "soon";
type Connector = { name: string; initials: string; tone: Tone; own?: boolean; data: string; status: Status; kind?: ConnectorKind; href?: string; source?: "emails" | "calendar_events" | "counterparties" | "bank_transactions" | "invoices" };

const CATEGORIES: { title: string; description: string; items: Connector[] }[] = [
  {
    title: "Messagerie",
    description: "Là où arrivent les tentatives de fraude.",
    items: [
      { name: "Messagerie Sentinelle", initials: "S", tone: "blue", own: true, data: "Mails entrants, expéditeurs, en-têtes", status: "demo", source: "emails" },
      { name: "Microsoft 365 / Outlook", kind: "mail", initials: "M", tone: "blue", data: "Mails entrants", status: "simulated" },
      { name: "Google Workspace / Gmail", kind: "mail", initials: "G", tone: "red", data: "Mails entrants", status: "simulated" },
    ],
  },
  {
    title: "Agenda & RH",
    description: "Pour savoir qui est absent ou en déplacement.",
    items: [
      { name: "Agenda Sentinelle", initials: "S", tone: "blue", own: true, data: "Réunions, absences, déplacements", status: "demo", source: "calendar_events" },
      { name: "Outlook / Google Agenda", kind: "calendar", initials: "A", tone: "teal", data: "Agendas de l'équipe", status: "simulated" },
      { name: "Lucca, PayFit, Factorial", kind: "hr", initials: "RH", tone: "violet", data: "Congés et absences validés", status: "soon" },
    ],
  },
  {
    title: "CRM & contacts",
    description: "Pour connaître vos interlocuteurs de confiance.",
    items: [
      { name: "Contacts Sentinelle", initials: "S", tone: "blue", own: true, data: "Tiers, interlocuteurs, numéros vérifiés", status: "demo", source: "counterparties" },
      { name: "HubSpot, Salesforce, Pipedrive", kind: "crm", initials: "CRM", tone: "orange", data: "Entreprises et contacts", status: "soon" },
      { name: "Sellsy, Axonaut", kind: "crm", initials: "FR", tone: "pink", data: "Clients et fournisseurs", status: "soon" },
    ],
  },
  {
    title: "Banque & comptabilité",
    description: "Pour connaître vos habitudes de paiement et vos IBAN.",
    items: [
      { name: "Banque Sentinelle", initials: "S", tone: "blue", own: true, data: "Relevé, virements, IBAN", status: "demo", source: "bank_transactions" },
      { name: "Open banking (DSP2)", kind: "bank", initials: "€", tone: "green", data: "Opérations de vos comptes, en lecture seule", status: "simulated" },
      { name: "Pennylane, Sage, Cegid, EBP, Odoo", kind: "accounting", initials: "C", tone: "amber", data: "Fournisseurs, factures, IBAN", status: "soon" },
      { name: "Import FEC / CSV / Excel", initials: "FEC", tone: "slate", data: "Reprise de l'historique comptable", status: "real", href: "/import" },
    ],
  },
];

/** Où s'affichent les alertes. Seule la console existe aujourd'hui ; le reste est montré dans le bureau simulé. */
const SURFACES: { icon: typeof Mail; title: string; text: string; demo: boolean }[] = [
  { icon: ShieldHalf, title: "Dans la console Sentinelle", text: "« À traiter » réunit les alertes, avec la raison de chaque alerte et l'action à faire.", demo: false },
  { icon: Mail, title: "À côté du mail", text: "Une carte d'analyse à côté du mail ouvert. Montrée dans le bureau simulé ; complément de messagerie en construction.", demo: true },
  { icon: Globe, title: "Sur la banque en ligne", text: "Un avertissement sur un IBAN ou un virement à risque. Montré dans le bureau simulé ; extension de navigateur en construction.", demo: true },
  { icon: MessageSquare, title: "Dans la messagerie d'équipe", text: "Les alertes urgentes partagées à l'équipe. Montrées dans le bureau simulé ; intégration en construction.", demo: true },
];

const STATUS: Record<Status, { label: string; tone: Tone }> = {
  demo: { label: "Démonstration · connecté", tone: "amber" },
  simulated: { label: "Démonstration", tone: "amber" },
  real: { label: "Disponible", tone: "blue" },
  soon: { label: "Bientôt", tone: "slate" },
};

export default async function ConnectorsPage() {
  const session = await getSession();
  const supabase = await createClient();
  const org = session.organization.id;
  const { simple } = await getSimpleMode();
  // Instance réelle : aucun parcours simulé, aucun outil du bureau de démonstration
  const CATALOG = env.DEMO_MODE
    ? CATEGORIES
    : CATEGORIES.map((c) => ({ ...c, items: c.items.filter((i) => i.status !== "demo").map((i) => (i.status === "simulated" ? { ...i, status: "soon" as const } : i)) }));
  // Mode TPE : messagerie, banque et compta d'abord ; CRM et logiciel RH repliés
  const isAdvanced = (c: Connector) => c.kind === "crm" || c.kind === "hr";
  const ORDER = ["Messagerie", "Banque & comptabilité", "Agenda & RH", "CRM & contacts"];
  const categories = simple
    ? [...CATALOG].sort((a, b) => ORDER.indexOf(a.title) - ORDER.indexOf(b.title)).map((c) => ({ ...c, items: c.items.filter((i) => !isAdvanced(i)) })).filter((c) => c.items.length)
    : CATALOG;
  const others = simple ? CATALOG.flatMap((c) => c.items.filter(isAdvanced)) : [];
  const { data: integrations } = await supabase.from("integrations").select("provider, last_sync_at, settings").eq("organization_id", org).like("provider", "demo-%");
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
              const link = env.DEMO_MODE ? connected.get(slug) : undefined;
              const st = link ? STATUS.demo : STATUS[c.status];
              return (
                <div key={c.name} className={cn("flex flex-col rounded-xl border p-4 transition", c.status === "demo" || link ? "border-amber-200 bg-amber-50/30" : "border-slate-200")}>
                  <Logo initials={c.initials} tone={c.tone} own={c.own} />
                  <p className="mt-3 text-sm font-semibold text-slate-900">{c.name}</p>
                  <p className="text-xs text-slate-500">{c.data}</p>
                  <div className="mt-4 flex items-center justify-between gap-2">
                    <Badge tone={st.tone}>{st.label}</Badge>
                    {c.status === "demo" && c.source ? (
                      <span className="flex items-center gap-1 text-xs text-slate-500">
                        <RefreshCw aria-hidden className="h-3 w-3" /> {counts[c.source]} {unit[c.source]}
                      </span>
                    ) : c.status === "simulated" && c.kind ? (
                      <ConnectButton provider={slug} name={c.name} kind={c.kind} connected={!!link} />
                    ) : c.href ? (
                      <Link href={c.href} className="rounded-full px-3 py-1 text-xs font-medium text-brand-700 ring-1 ring-brand-200 transition hover:bg-brand-50">Importer</Link>
                    ) : null}
                  </div>
                  {link && (
                    <div className="mt-2 flex items-center justify-between gap-2 text-xs text-amber-800">
                      <span className="flex items-center gap-1"><Check className="h-3 w-3" /> Connexion simulée {link.last_sync_at ? new Date(link.last_sync_at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }) : ""}</span>
                      <form action={disconnectDemo}>
                        <input type="hidden" name="provider" value={slug} />
                        <button className="text-slate-500 underline-offset-2 hover:text-red-700 hover:underline">Déconnecter</button>
                      </form>
                    </div>
                  )}
                  {c.status === "demo" && (
                    <p className="mt-2 flex items-center gap-1 text-xs text-slate-600"><Check className="h-3 w-3" /> Outil du bureau simulé, analysé en direct</p>
                  )}
                  {c.status === "simulated" && !link && (
                    <p className="mt-2 text-xs text-slate-600">Parcours simulé : aucune connexion réelle à l&apos;outil.</p>
                  )}
                </div>
              );
  };

  return (
    <div className="space-y-8 px-6 py-6 xl:px-8">
      <header>
        <h1 className="text-2xl font-semibold">Connecteurs</h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-500">
          Sentinelle se branche sur les outils que vous utilisez déjà, en lecture seule. Aujourd&apos;hui, l&apos;import de fichier et l&apos;<Link href="/settings/api" className="font-medium text-brand-700 underline underline-offset-2">API</Link> sont disponibles ; les connexions directes aux outils sont {env.DEMO_MODE ? "simulées, étiquetées « Démonstration »" : "en construction"}.
        </p>
      </header>

      {/* Flux */}
      <section className="grid items-center gap-3 rounded-xl bg-surface-2/70 p-5 md:grid-cols-[1fr_auto_1fr_auto_1fr]">
        <Step icon={Database} title="Vos outils" text="Messagerie, agenda, CRM, banque, compta" />
        <ArrowRight className="mx-auto hidden h-5 w-5 text-slate-400 md:block" />
        <Step icon={ShieldHalf} title="Sentinelle" text="Croise les données et enquête en arrière-plan" highlight />
        <ArrowRight className="mx-auto hidden h-5 w-5 text-slate-400 md:block" />
        <Step icon={BellRing} title="Vos alertes" text="Dans la console, avec la raison et l'action à faire" />
      </section>

      {/* Garanties */}
      <section className="flex flex-wrap gap-2">
        {[
          [Eye, "Lecture seule"],
          [Lock, "Connexions chiffrées"],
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
        <details className="group rounded-xl border bg-card">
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
          {SURFACES.map(({ icon: Icon, title, text, demo }) => (
            <div key={title} className="rounded-xl border border-slate-200 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex rounded-xl bg-brand-50 p-2 text-brand-600"><Icon aria-hidden className="h-4 w-4" /></span>
                <Badge tone={demo ? "amber" : "blue"}>{demo ? "Démonstration" : "Disponible"}</Badge>
              </div>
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
    <div className={cn("flex items-center gap-3 rounded-xl p-4", highlight ? "bg-brand-600 text-white" : "bg-white")}>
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
  violet: "bg-brand-100 text-brand-700",
  pink: "bg-slate-100 text-slate-700",
  teal: "bg-slate-100 text-slate-700",
  orange: "bg-orange-100 text-orange-700",
};

/** Pastille à initiales (pas de logo de marque tiers) ; logo Sentinelle pour nos propres outils de démonstration. */
function Logo({ initials, tone, own }: { initials: string; tone: Tone; own?: boolean }) {
  if (own) {
    return (
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50">
        <LogoMark className="h-6" />
      </div>
    );
  }
  return <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-bold", LOGO_TONES[tone])}>{initials}</div>;
}

const slugify = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
