import type { ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * KIT DU SITE PUBLIC — à utiliser sur TOUTES les pages publiques (référence : docs/IDENTITE-DE-MARQUE.md).
 * Forme signature : l'alvéole (l'hexagone du logo). Accent chaleureux : Balise (formes seulement).
 * Aucune donnée fictive. Composants serveur (pas d'état) : accessibles sans JavaScript.
 */

/* ---------- Formes ---------- */

/** L'alvéole du logo, pleine ou au trait. Décorative par défaut. */
export function Alveole({ className, tone = "brand", outline = false, children }: { className?: string; tone?: "brand" | "beacon" | "night" | "white" | "verified"; outline?: boolean; children?: ReactNode }) {
  const color = { brand: "#1a56cf", beacon: "#f08a24", night: "#0d2556", white: "#ffffff", verified: "#0f7a55" }[tone];
  return (
    <span aria-hidden className={cn("relative inline-flex shrink-0 items-center justify-center", className)}>
      <svg viewBox="0 0 92 104" className="absolute inset-0 h-full w-full">
        <polygon points="46,6 86,29 86,75 46,98 6,75 6,29" fill={outline ? "none" : color} stroke={color} strokeWidth={outline ? 6 : 8} strokeLinejoin="round" />
      </svg>
      {children && <span className="relative">{children}</span>}
    </span>
  );
}

/** Motif d'alvéoles au trait, très léger, pour les en-têtes de page (fond bleu nuit). Ne gêne jamais la lecture. */
export function Honeycomb({ className, side = "right", accent = true }: { className?: string; side?: "right" | "left"; accent?: boolean }) {
  const cells: [number, number, number][] = [];
  for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) cells.push([c * 60 + (r % 2 ? 30 : 0), r * 52, (r * 7 + c) % 5]);
  return (
    <svg aria-hidden viewBox="0 0 420 300" className={cn("pointer-events-none absolute top-0 h-full w-auto", side === "right" ? "right-0" : "left-0", className)} preserveAspectRatio="xMaxYMid slice">
      {cells.map(([x, y, k], i) => (
        <polygon
          key={i}
          transform={`translate(${x} ${y})`}
          points="30,2 56,17 56,47 30,62 4,47 4,17"
          fill={accent && k === 0 && i % 9 === 0 ? "#f08a24" : "none"}
          stroke={accent && k === 0 && i % 9 === 0 ? "#f08a24" : "#5a8ae9"}
          strokeOpacity={accent && k === 0 && i % 9 === 0 ? 1 : side === "right" ? 0.08 + (x / 420) * 0.22 : 0.3 - (x / 420) * 0.22}
          strokeWidth={1.2}
        />
      ))}
    </svg>
  );
}

/* ---------- Mise en page ---------- */

const TONES = {
  white: "bg-white",
  sky: "bg-brand-50",
  night: "bg-brand-900 text-white",
} as const;

/** Une section de page : fond, marges et largeur communs à tout le site. */
export function Section({ id, tone = "white", labelledBy, className, children, narrow = false }: { id?: string; tone?: keyof typeof TONES; labelledBy?: string; className?: string; children: ReactNode; narrow?: boolean }) {
  return (
    <section id={id} aria-labelledby={labelledBy} className={cn("scroll-mt-24", TONES[tone], className)}>
      <div className={cn("mx-auto px-6 py-16 sm:py-20", narrow ? "max-w-3xl" : "max-w-6xl")}>{children}</div>
    </section>
  );
}

/** Titre de section + chapeau. `dark` sur fond bleu nuit. */
export function SectionTitle({ id, title, lead, dark = false, center = false, as: Tag = "h2" }: { id?: string; title: ReactNode; lead?: ReactNode; dark?: boolean; center?: boolean; as?: "h2" | "h3" }) {
  return (
    <div className={cn(center && "mx-auto text-center")}>
      <Tag id={id} className={cn("max-w-3xl text-balance font-semibold tracking-tight", Tag === "h2" ? "text-3xl sm:text-4xl" : "text-2xl", dark ? "text-white" : "text-slate-900", center && "mx-auto")}>{title}</Tag>
      {lead && <p className={cn("mt-4 max-w-2xl text-pretty text-lg leading-relaxed", dark ? "text-brand-100" : "text-slate-600", center && "mx-auto")}>{lead}</p>}
    </div>
  );
}

/** « En bref » : trois lignes pour le dirigeant pressé, en haut de chaque page de contenu. */
export function InShort({ items }: { items: ReactNode[] }) {
  return (
    <aside aria-label="En bref" className="rounded-2xl border border-brand-100 bg-white p-6 shadow-[0_12px_32px_-20px_rgba(13,37,86,0.35)]">
      <p className="text-sm font-semibold text-brand-800">En bref</p>
      <HexList className="mt-3" items={items} />
    </aside>
  );
}

/** Liste à puces en alvéoles. */
export function HexList({ items, className, dark = false }: { items: ReactNode[]; className?: string; dark?: boolean }) {
  return (
    <ul className={cn("space-y-2.5", className)}>
      {items.map((it, i) => (
        <li key={i} className={cn("flex gap-3 leading-relaxed", dark ? "text-brand-100" : "text-slate-700")}>
          <Alveole tone={i === 0 ? "beacon" : "brand"} className="mt-[0.35em] h-3.5 w-3" />
          <span className="min-w-0">{it}</span>
        </li>
      ))}
    </ul>
  );
}

/* ---------- Statuts et confiance ---------- */

/** Statut honnête d'une fonctionnalité. Texte + forme : jamais la couleur seule. */
export function StatusBadge({ status }: { status: "available" | "building" }) {
  return status === "available" ? (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-verified-bg px-2.5 py-0.5 text-xs font-semibold text-verified">
      <Alveole tone="verified" className="h-2.5 w-2" /> Disponible
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-beacon-100 px-2.5 py-0.5 text-xs font-semibold text-beacon-700">
      <Alveole tone="beacon" outline className="h-2.5 w-2" /> En construction
    </span>
  );
}

/** Date de mise à jour visible : la page vit. */
export function Updated({ date, dark = false }: { date: string; dark?: boolean }) {
  return <p className={cn("text-sm", dark ? "text-brand-200" : "text-slate-500")}>Mis à jour le {date}</p>;
}

/** Encadré : information (bleu), conseil (balise) ou urgence (alerte). */
export function Callout({ tone = "info", title, children }: { tone?: "info" | "tip" | "alert"; title: ReactNode; children: ReactNode }) {
  const t = {
    info: "border-brand-200 bg-brand-50 text-slate-700",
    tip: "border-beacon-300 bg-beacon-100/60 text-slate-800",
    alert: "border-alert/30 bg-alert-bg text-slate-800",
  }[tone];
  return (
    <div className={cn("rounded-2xl border-l-4 p-5", t)} role={tone === "alert" ? "note" : undefined}>
      <p className={cn("font-semibold", tone === "alert" ? "text-alert" : "text-slate-900")}>{title}</p>
      <div className="mt-1.5 leading-relaxed">{children}</div>
    </div>
  );
}

/* ---------- Trouver les réponses ---------- */

/**
 * JSON sûr à placer dans <script type="application/ld+json"> : `<`, `>` et `&` sont échappés
 * (un texte contenant « </script> » ne peut pas fermer la balise), ainsi que U+2028 et U+2029.
 */
export function jsonLd(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

/** Questions fréquentes : <details> natif (clavier, lecteurs d'écran, sans JavaScript) + données structurées pour les moteurs. */
export function Faq({ items, id = "questions", structuredData = true }: { items: { q: string; a: ReactNode; text: string }[]; id?: string; structuredData?: boolean }) {
  const data = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: items.map((i) => ({ "@type": "Question", name: i.q, acceptedAnswer: { "@type": "Answer", text: i.text } })) };
  return (
    // overflow-hidden : le fond de survol suit les coins arrondis de la boîte
    <div id={id} className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white">
      {items.map((it) => (
        <details key={it.q} className="group">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-left font-semibold text-slate-900 marker:hidden transition-colors hover:bg-brand-50 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand-700 [&::-webkit-details-marker]:hidden">
            {it.q}
            <span aria-hidden className="text-xl leading-none text-brand-700 transition-transform group-open:rotate-45 motion-reduce:transition-none">+</span>
          </summary>
          <div className="px-5 pb-5 leading-relaxed text-slate-700">{it.a}</div>
        </details>
      ))}
      {/* Un seul bloc FAQPage par page : passer structuredData={false} aux FAQ suivantes et utiliser FaqStructuredData */}
      {structuredData && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(data) }} />}
    </div>
  );
}

/** Données structurées FAQPage d'une page qui affiche plusieurs FAQ (une seule déclaration pour toutes les questions). */
export function FaqStructuredData({ items }: { items: { q: string; text: string }[] }) {
  const data = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: items.map((i) => ({ "@type": "Question", name: i.q, acceptedAnswer: { "@type": "Answer", text: i.text } })) };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(data) }} />;
}

/** Sommaire d'une page longue : liens d'ancre, collant sur grand écran. */
export function InPageToc({ items, label = "Sur cette page" }: { items: { href: string; label: string }[]; label?: string }) {
  return (
    <nav aria-label={label} className="lg:sticky lg:top-24">
      <p className="text-sm font-semibold text-slate-900">{label}</p>
      <ul className="mt-2 border-l border-slate-200">
        {items.map((i) => (
          <li key={i.href}>
            <a href={i.href} className="-ml-px flex min-h-11 items-center border-l-2 border-transparent py-1.5 pl-4 text-sm text-slate-600 hover:border-brand-600 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-brand-700">{i.label}</a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** « Et ensuite ? » en bas de page : jamais de cul-de-sac. */
export function NextSteps({ items, title = "Et ensuite ?" }: { items: { href: string; title: string; text: string }[]; title?: string }) {
  return (
    <section aria-labelledby="ensuite" className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-6xl px-6 py-14">
        <h2 id="ensuite" className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h2>
        <ul className="mt-6 grid gap-4 md:grid-cols-3">
          {items.map((i) => (
            <li key={i.href}>
              <Link href={i.href} className="group flex h-full flex-col rounded-2xl border border-slate-200 p-5 transition-colors hover:border-brand-300 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700">
                <span className="flex items-center gap-2 font-semibold text-slate-900"><Alveole tone="brand" className="h-3.5 w-3" />{i.title}</span>
                <span className="mt-1.5 text-sm leading-relaxed text-slate-600">{i.text}</span>
                <span className="mt-3 text-sm font-medium text-brand-700 underline-offset-4 group-hover:underline">Lire la page</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
