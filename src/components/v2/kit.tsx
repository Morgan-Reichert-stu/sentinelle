import type { ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * KIT DA V2 (docs/DA-V2.md). Système visuel : les panneaux de sécurité (ISO 3864), connus de tous sans apprentissage.
 * - stop  : cercle rouge barré   → « Ne payez pas »
 * - care  : triangle ambre       → « Prudence, vérifiez »
 * - act   : cercle bleu plein    → « Action à faire »
 * - safe  : carré vert           → « Sûr, confirmé »
 * Un panneau n'est jamais seul : il est toujours accompagné d'un mot (daltonisme, lecteurs d'écran).
 */
export type SignKind = "stop" | "care" | "act" | "safe";

export const SIGN_LABEL: Record<SignKind, string> = { stop: "Stop", care: "Prudence", act: "À faire", safe: "Sûr" };

export function Sign({ kind, className }: { kind: SignKind; className?: string }) {
  const c = cn("h-8 w-8 shrink-0", className);
  if (kind === "stop")
    return (
      <svg viewBox="0 0 32 32" className={c} aria-hidden>
        <circle cx="16" cy="16" r="13" fill="#fff" stroke="var(--v2-red)" strokeWidth="5" />
        <path d="M7 7l18 18" stroke="var(--v2-red)" strokeWidth="4.5" />
      </svg>
    );
  if (kind === "care")
    return (
      <svg viewBox="0 0 32 32" className={c} aria-hidden>
        <path d="M16 3l14 25H2z" fill="var(--v2-amber-sign)" stroke="var(--v2-ink)" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M16 12v8" stroke="var(--v2-ink)" strokeWidth="3" strokeLinecap="round" />
        <circle cx="16" cy="24" r="1.8" fill="var(--v2-ink)" />
      </svg>
    );
  if (kind === "act")
    return (
      <svg viewBox="0 0 32 32" className={c} aria-hidden>
        <circle cx="16" cy="16" r="15" fill="var(--v2-blue)" />
        <path d="M9 16h13M17 10l6 6-6 6" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  return (
    <svg viewBox="0 0 32 32" className={c} aria-hidden>
      <rect x="2" y="2" width="28" height="28" rx="4" fill="var(--v2-green)" />
      <path d="M9 16.5l5 5 9-11" stroke="#fff" strokeWidth="3.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const TONE: Record<SignKind, string> = {
  stop: "bg-(--v2-red-bg) text-(--v2-red)",
  care: "bg-(--v2-amber-bg) text-(--v2-amber)",
  act: "bg-(--v2-blue-bg) text-(--v2-blue)",
  safe: "bg-(--v2-green-bg) text-(--v2-green)",
};

/** Étiquette de statut : panneau + mot. */
export function Pill({ kind, children }: { kind: SignKind; children: ReactNode }) {
  return (
    <span className={cn("inline-flex items-center gap-2 rounded-full py-1 pl-1 pr-3 text-sm font-bold", TONE[kind])}>
      <Sign kind={kind} className="h-6 w-6" />
      {children}
    </span>
  );
}

/** Statut honnête : disponible / en construction (règle : seulement ce qui existe ou est en construction). */
export function Status({ ready }: { ready: boolean }) {
  return ready ? <Pill kind="safe">Disponible</Pill> : <Pill kind="care">En construction</Pill>;
}

export function Container({ children, className, narrow }: { children: ReactNode; className?: string; narrow?: boolean }) {
  return <div className={cn("mx-auto w-full px-5 sm:px-8", narrow ? "max-w-3xl" : "max-w-6xl", className)}>{children}</div>;
}

export function Band({ id, labelledBy, tone = "paper", children, className }: { id?: string; labelledBy?: string; tone?: "paper" | "white" | "sand" | "night"; children: ReactNode; className?: string }) {
  const bg = { paper: "bg-(--v2-paper)", white: "bg-white", sand: "bg-(--v2-sand)", night: "v2-dark bg-(--v2-night) text-white" }[tone];
  return (
    <section id={id} aria-labelledby={labelledBy} className={cn("scroll-mt-24 py-14 sm:py-20", bg, className)}>
      {children}
    </section>
  );
}

export function H2({ id, children, lead, dark }: { id: string; children: ReactNode; lead?: ReactNode; dark?: boolean }) {
  return (
    <div className="max-w-3xl">
      <h2 id={id} className={cn("text-balance text-[1.9rem] font-extrabold leading-tight tracking-tight sm:text-[2.4rem]", dark ? "text-white" : "text-(--v2-ink)")}>
        {children}
      </h2>
      {lead && <p className={cn("mt-4 text-pretty text-lg sm:text-xl", dark ? "text-(--v2-paper)" : "text-(--v2-ink-2)")}>{lead}</p>}
    </div>
  );
}

/** Bouton-lien. Cible ≥ 48 px (WCAG 2.5.8 demande 24 px ; 48 px pour les pouces et les mains moins sûres). */
export function Button({ href, children, variant = "primary", className }: { href: string; children: ReactNode; variant?: "primary" | "secondary" | "light"; className?: string }) {
  const look = {
    primary: "bg-(--v2-blue) text-white hover:bg-[#143d80]",
    secondary: "border-2 border-(--v2-ink) bg-transparent text-(--v2-ink) hover:bg-(--v2-sand)",
    light: "bg-white text-(--v2-ink) hover:bg-(--v2-paper)",
  }[variant];
  return (
    <Link href={href} className={cn("v2-anim inline-flex min-h-12 items-center justify-center gap-2 rounded-lg px-6 text-base font-bold", look, className)}>
      {children}
    </Link>
  );
}

/** En-tête de page de contenu : clair, titre + chapeau + date ; pas d'image décorative. */
export function PageHead({ title, lead, updated, children }: { title: string; lead: ReactNode; updated?: string; children?: ReactNode }) {
  return (
    <header className="border-b-2 border-(--v2-ink) bg-(--v2-paper) py-12 sm:py-16">
      <Container>
        <h1 className="max-w-4xl text-balance text-[2.3rem] font-extrabold leading-[1.1] tracking-tight sm:text-[3.2rem]">{title}</h1>
        <p className="mt-5 max-w-3xl text-pretty text-xl text-(--v2-ink-2)">{lead}</p>
        {updated && <p className="mt-4 text-base text-(--v2-ink-2)">Mis à jour le {updated}</p>}
        {children}
      </Container>
    </header>
  );
}

/** « En bref » : trois phrases à retenir, pour qui ne lira que ça. */
export function InShort({ items }: { items: ReactNode[] }) {
  return (
    <aside aria-labelledby="en-bref" className="rounded-xl border-2 border-(--v2-ink) bg-white p-6 sm:p-8">
      <h2 id="en-bref" className="text-lg font-extrabold uppercase tracking-wide">En bref</h2>
      <ul className="mt-4 space-y-3">
        {items.map((it, i) => (
          <li key={i} className="flex gap-3">
            <Sign kind="safe" className="mt-1 h-6 w-6" />
            <span>{it}</span>
          </li>
        ))}
      </ul>
    </aside>
  );
}

/** Questions repliables : <details> natif (clavier et lecteurs d'écran sans script). */
export function Faq({ items }: { items: { q: string; a: ReactNode }[] }) {
  return (
    <div className="divide-y-2 divide-(--v2-line) border-y-2 border-(--v2-line)">
      {items.map((it) => (
        <details key={it.q} className="group">
          <summary className="flex min-h-14 cursor-pointer items-center justify-between gap-4 py-4 text-lg font-bold hover:text-(--v2-blue)">
            <span>{it.q}</span>
            <span aria-hidden className="grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 border-current text-xl leading-none group-open:rotate-45 motion-reduce:transition-none v2-anim">+</span>
          </summary>
          <div className="max-w-3xl pb-6 text-(--v2-ink-2)">{it.a}</div>
        </details>
      ))}
    </div>
  );
}

/** Pour aller plus loin : trois liens vers les pages suivantes. */
export function NextLinks({ items }: { items: { href: string; title: string; text: string }[] }) {
  return (
    <nav aria-labelledby="suite" className="border-t-2 border-(--v2-ink) bg-(--v2-paper) py-14">
      <Container>
        <h2 id="suite" className="text-2xl font-extrabold">Pour aller plus loin</h2>
        <ul className="mt-6 grid gap-4 md:grid-cols-3">
          {items.map((it) => (
            <li key={it.href}>
              <Link href={it.href} className="v2-anim group flex h-full flex-col rounded-xl border-2 border-(--v2-line) bg-white p-6 hover:border-(--v2-ink)">
                <span className="text-lg font-bold text-(--v2-blue) underline decoration-2 underline-offset-4">{it.title}</span>
                <span className="mt-2 text-base text-(--v2-ink-2)">{it.text}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </nav>
  );
}
