import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BellRing, Globe, Database, Eye, Lock, Mail, MessageSquare, ShieldCheck, ShieldHalf, Undo2 } from "lucide-react";
import { getSession } from "@/core/auth/session";
import { Badge, cn, type Tone } from "@/components/ui";
import { getSimpleMode } from "@/core/simple-mode";

export const metadata: Metadata = { title: "Connecteurs" };

/**
 * PAGE CONNECTEURS : comment Sentinelle se branche sur les outils existants de la PME, en lecture seule.
 * HONNÊTETÉ (pratiques commerciales) : rien n'est présenté comme « Disponible » s'il n'est pas réellement branché.
 *  - "real" : fonctionne vraiment (import de fichier) ;
 *  - "soon" : feuille de route.
 * Pas de logo de marque : les noms en texte suffisent à indiquer l'outil, sans suggérer de partenariat.
 */
type Status = "real" | "soon";
type ConnectorKind = "mail" | "calendar" | "hr" | "crm" | "bank" | "accounting";
type Connector = { name: string; initials: string; tone: Tone; data: string; status: Status; kind?: ConnectorKind; href?: string };

const CATEGORIES: { title: string; description: string; items: Connector[] }[] = [
  {
    title: "Messagerie",
    description: "Là où arrivent les tentatives de fraude.",
    items: [
      { name: "Microsoft 365 / Outlook", kind: "mail", initials: "M", tone: "blue", data: "Mails entrants", status: "soon" },
      { name: "Google Workspace / Gmail", kind: "mail", initials: "G", tone: "red", data: "Mails entrants", status: "soon" },
    ],
  },
  {
    title: "Agenda & RH",
    description: "Pour savoir qui est absent ou en déplacement.",
    items: [
      { name: "Outlook / Google Agenda", kind: "calendar", initials: "A", tone: "teal", data: "Agendas de l'équipe", status: "soon" },
      { name: "Lucca, PayFit, Factorial", kind: "hr", initials: "RH", tone: "violet", data: "Congés et absences validés", status: "soon" },
    ],
  },
  {
    title: "CRM & contacts",
    description: "Pour connaître vos interlocuteurs de confiance.",
    items: [
      { name: "HubSpot, Salesforce, Pipedrive", kind: "crm", initials: "CRM", tone: "orange", data: "Entreprises et contacts", status: "soon" },
      { name: "Sellsy, Axonaut", kind: "crm", initials: "FR", tone: "pink", data: "Clients et fournisseurs", status: "soon" },
    ],
  },
  {
    title: "Banque & comptabilité",
    description: "Pour connaître vos habitudes de paiement et vos IBAN.",
    items: [
      { name: "Open banking (DSP2)", kind: "bank", initials: "€", tone: "green", data: "Opérations de vos comptes, en lecture seule", status: "soon" },
      { name: "Pennylane, Sage, Cegid, EBP, Odoo", kind: "accounting", initials: "C", tone: "amber", data: "Fournisseurs, factures, IBAN", status: "soon" },
      { name: "Import FEC / CSV / Excel", initials: "FEC", tone: "slate", data: "Reprise de l'historique comptable", status: "real", href: "/import" },
    ],
  },
];

/** Où s'affichent les alertes. Seule la console existe aujourd'hui ; le reste est en construction. */
const SURFACES: { icon: typeof Mail; title: string; text: string; soon: boolean }[] = [
  { icon: ShieldHalf, title: "Dans la console Sentinelle", text: "« À traiter » réunit les alertes, avec la raison de chaque alerte et l'action à faire.", soon: false },
  { icon: Mail, title: "À côté du mail", text: "Une carte d'analyse à côté du mail ouvert : complément de messagerie en construction.", soon: true },
  { icon: Globe, title: "Sur la banque en ligne", text: "Un avertissement sur un IBAN ou un virement à risque : extension de navigateur en construction.", soon: true },
  { icon: MessageSquare, title: "Dans la messagerie d'équipe", text: "Les alertes urgentes partagées à l'équipe : intégration en construction.", soon: true },
];

const STATUS: Record<Status, { label: string; tone: Tone }> = {
  real: { label: "Disponible", tone: "blue" },
  soon: { label: "Bientôt", tone: "slate" },
};

export default async function ConnectorsPage() {
  await getSession();
  const { simple } = await getSimpleMode();
  const CATALOG = CATEGORIES;
  // Mode TPE : messagerie, banque et compta d'abord ; CRM et logiciel RH repliés
  const isAdvanced = (c: Connector) => c.kind === "crm" || c.kind === "hr";
  const ORDER = ["Messagerie", "Banque & comptabilité", "Agenda & RH", "CRM & contacts"];
  const categories = simple
    ? [...CATALOG].sort((a, b) => ORDER.indexOf(a.title) - ORDER.indexOf(b.title)).map((c) => ({ ...c, items: c.items.filter((i) => !isAdvanced(i)) })).filter((c) => c.items.length)
    : CATALOG;
  const others = simple ? CATALOG.flatMap((c) => c.items.filter(isAdvanced)) : [];
  const renderCard = (c: Connector) => {
    const st = STATUS[c.status];
    return (
      <div key={c.name} className="flex flex-col rounded-xl border border-slate-200 p-4 transition">
        <Logo initials={c.initials} tone={c.tone} />
        <p className="mt-3 text-sm font-semibold text-slate-900">{c.name}</p>
        <p className="text-xs text-slate-500">{c.data}</p>
        <div className="mt-4 flex items-center justify-between gap-2">
          <Badge tone={st.tone}>{st.label}</Badge>
          {c.href && (
            <Link href={c.href} className="rounded-full px-3 py-1 text-xs font-medium text-brand-700 ring-1 ring-brand-200 transition hover:bg-brand-50">Importer</Link>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-8 px-6 py-6 xl:px-8">
      <header>
        <h1 className="text-2xl font-semibold">Connecteurs</h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-500">
          Sentinelle se branche sur les outils que vous utilisez déjà, en lecture seule. Aujourd&apos;hui, l&apos;import de fichier et l&apos;<Link href="/settings/api" className="font-medium text-brand-700 underline underline-offset-2">API</Link> sont disponibles ; les connexions directes aux outils sont en construction.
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
          {SURFACES.map(({ icon: Icon, title, text, soon }) => (
            <div key={title} className="rounded-xl border border-slate-200 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex rounded-xl bg-brand-50 p-2 text-brand-600"><Icon aria-hidden className="h-4 w-4" /></span>
                <Badge tone={soon ? "slate" : "blue"}>{soon ? "En construction" : "Disponible"}</Badge>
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

/** Pastille à initiales (pas de logo de marque tiers). */
function Logo({ initials, tone }: { initials: string; tone: Tone }) {
  return <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-bold", LOGO_TONES[tone])}>{initials}</div>;
}
