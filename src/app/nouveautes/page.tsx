import type { Metadata } from "next";
import { SceneNouveautes } from "@/components/illustrations/scenes";
import Link from "next/link";
import { BadgeCheck, Globe, Handshake, KeyRound, ShieldCheck, type LucideIcon } from "lucide-react";
import { SiteShell, PageHero } from "@/components/site/site-shell";
import { Alveole, InPageToc, InShort, NextSteps, Section, SectionTitle, StatusBadge } from "@/components/site/kit";
import { EN_CONSTRUCTION, NOUVEAUTES, type Nouveaute, type NouveauteCategory } from "@/content/nouveautes";

export const metadata: Metadata = {
  title: "Nouveautés",
  description:
    "Le journal des nouveautés de Sentinelle, jour par jour : protection contre la fraude, vérification des entreprises, sécurité des comptes. Et ce qui est en construction.",
};

const UPDATED = "7 décembre 2026";

/** Catégorie : une icône ET un mot (jamais la couleur seule). */
const CATEGORY_ICON: Record<NouveauteCategory, LucideIcon> = {
  Protection: ShieldCheck,
  Vérification: BadgeCheck,
  "Sécurité des comptes": KeyRound,
  Site: Globe,
  Partenaires: Handshake,
};

function longDate(iso: string) {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

/** Regroupe par jour, dans l'ordre du fichier (le plus récent d'abord). */
function byDay(items: Nouveaute[]) {
  const days: { date: string; items: Nouveaute[] }[] = [];
  for (const it of items) {
    const last = days.at(-1);
    if (last?.date === it.date) last.items.push(it);
    else days.push({ date: it.date, items: [it] });
  }
  return days;
}

const hex = (cx: number, cy: number, r: number) =>
  [[0, -r], [0.866 * r, -r / 2], [0.866 * r, r / 2], [0, r], [-0.866 * r, r / 2], [-0.866 * r, -r / 2]].map(([x, y]) => `${cx + x},${cy + y}`).join(" ");


function CategoryLabel({ category }: { category: NouveauteCategory }) {
  const Icon = CATEGORY_ICON[category];
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-800">
      <Icon aria-hidden className="h-4 w-4" />
      {category}
    </span>
  );
}

export default function NouveautesPage() {
  const days = byDay(NOUVEAUTES);
  const total = NOUVEAUTES.length;

  return (
    <SiteShell>
      <PageHero
        title="Nouveautés"
        lead="Sentinelle avance chaque jour. Voici ce qui a changé pour vous, jour après jour, et ce qui est en construction."
        updated={UPDATED}
        art={<SceneNouveautes className="h-auto w-full max-w-md lg:w-[30rem] lg:max-w-none" />}
      />

      <Section tone="white" className="[&>div]:pb-0">
        <InShort
          items={[
            <>{total} nouveautés en {days.length} jours, toutes tirées de notre historique de travail réel.</>,
            <>Chaque entrée dit ce que ça change pour vous, et dans quel domaine.</>,
            <>Ce qui n&apos;est pas encore branché est marqué « En construction », en bas de page.</>,
          ]}
        />
      </Section>

      <Section tone="white" labelledBy="journal">
        <div className="grid gap-10 lg:grid-cols-[13rem_1fr] lg:gap-14">
          <div>
            <InPageToc
              items={[
                ...days.map((d) => ({ href: `#jour-${d.date}`, label: longDate(d.date) })),
                { href: "#en-construction", label: "En construction" },
              ]}
            />
          </div>

          <div className="min-w-0">
            <h2 id="journal" className="sr-only">Journal des nouveautés, le plus récent en premier</h2>
            <ol className="relative">
              {days.map((d, di) => (
                <li key={d.date} className="relative pb-12 pl-12 last:pb-0 sm:pl-14">
                  {/* Le fil de la frise */}
                  <span aria-hidden className="absolute bottom-0 left-[13px] top-8 w-px bg-brand-200 sm:left-[15px]" />
                  <Alveole tone={di === 0 ? "beacon" : "night"} outline={di !== 0} className="absolute left-0 top-0.5 h-8 w-7 sm:h-9 sm:w-8" />
                  <h3 id={`jour-${d.date}`} className="scroll-mt-28 text-2xl font-semibold tracking-tight text-slate-900">
                    <time dateTime={d.date}>{longDate(d.date)}</time>
                    <span className="ml-3 align-middle text-base font-normal text-slate-600">
                      {d.items.length} nouveauté{d.items.length > 1 ? "s" : ""}
                    </span>
                  </h3>
                  <ul className="mt-5 grid gap-3 md:grid-cols-2">
                    {d.items.map((it) => (
                      <li key={it.title} className="rounded-xl border border-slate-200 bg-white p-5">
                        <CategoryLabel category={it.category} />
                        <h4 className="mt-2 text-balance text-lg font-semibold leading-snug text-slate-900">{it.title}</h4>
                        <p className="mt-1.5 text-pretty leading-relaxed text-slate-700">{it.text}</p>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </Section>

      <Section id="en-construction" tone="sky" labelledBy="en-construction-titre">
        <SectionTitle
          id="en-construction-titre"
          title="En construction"
          lead="Le code est écrit. Il reste à le brancher sur un prestataire ou un éditeur. Dans la démonstration, ces étapes sont simulées et étiquetées comme telles."
        />
        <ul className="mt-10 grid gap-4 md:grid-cols-2">
          {EN_CONSTRUCTION.map((it) => (
            <li key={it.title} className="flex flex-col rounded-xl border border-brand-100 bg-white p-5">
              <div><StatusBadge status="building" /></div>
              <h3 className="mt-3 text-lg font-semibold text-slate-900">{it.title}</h3>
              <p className="mt-1.5 leading-relaxed text-slate-700">{it.text}</p>
            </li>
          ))}
        </ul>
        <p className="mt-8 max-w-2xl leading-relaxed text-slate-700">
          Le détail, connecteur par connecteur, est sur la page{" "}
          <Link href="/connecteurs" className="font-medium text-brand-800 underline underline-offset-4 hover:text-brand-900">Connecteurs et API</Link>.
        </p>
      </Section>

      <NextSteps
        items={[
          { href: "/comment-ca-marche", title: "Comment ça marche", text: "Ce que Sentinelle regarde avant chaque paiement, et ce qu'il vous dit de faire." },
          { href: "/securite", title: "Sécurité et données", text: "Comment vos comptes et vos données sont protégés, ce qui est réel et ce qui est simulé." },
          { href: "/questions", title: "Questions fréquentes", text: "Prix, données, partenaires : les réponses courtes aux questions qu'on nous pose." },
        ]}
      />
    </SiteShell>
  );
}
