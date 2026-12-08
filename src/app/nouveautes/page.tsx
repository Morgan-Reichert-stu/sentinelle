import type { Metadata } from "next";
import { SceneNouveautes } from "@/components/illustrations/scenes";
import Link from "next/link";
import { connection } from "next/server";
import { BadgeCheck, Globe, Handshake, KeyRound, ShieldCheck, type LucideIcon } from "lucide-react";
import { SiteShell, PageHero } from "@/components/site/site-shell";
import { Alveole, InPageToc, NextSteps, Section, SectionTitle, StatusBadge } from "@/components/site/kit";
import { EN_CONSTRUCTION, NOUVEAUTES, type Nouveaute, type NouveauteCategory } from "@/content/nouveautes";
import { SimpleMarkdown } from "@/components/community/simple-markdown";
import { publicReleaseNotes } from "@/core/community/status";
import { AUDIENCE_SHORT, RELEASE_CATEGORY_LABELS } from "@/core/community/shared";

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


function CategoryLabel({ category }: { category: NouveauteCategory }) {
  const Icon = CATEGORY_ICON[category];
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-800">
      <Icon aria-hidden className="h-4 w-4" />
      {category}
    </span>
  );
}

/** Date d'une note publiée par l'équipe (horodatage complet), au format long, heure de Paris. */
function noteDate(iso: string) {
  return new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" });
}

export default async function NouveautesPage() {
  // Les notes publiées depuis la console d'équipe s'affichent au-dessus du journal, sans attendre un déploiement
  await connection();
  const notes = await publicReleaseNotes(30);
  const days = byDay(NOUVEAUTES);

  return (
    <SiteShell>
      <PageHero
        title="Nouveautés"
        lead="Ce qui a changé pour vous, daté, du plus récent au plus ancien. Ce qui n'est pas encore branché est marqué « En construction », en bas de page."
        updated={UPDATED}
        art={<SceneNouveautes className="h-auto w-full max-w-md lg:w-[30rem] lg:max-w-none" />}
      />

      {notes.length > 0 && (
        <Section tone="white" labelledBy="notes-de-version" narrow>
          <SectionTitle id="notes-de-version" title="Dernières notes de version" lead="Publiées par l'équipe Sentinelle au fil des mises en service." />
          <ol className="mt-8 divide-y divide-slate-100 border-y border-slate-100">
            {notes.map((n) => (
              <li key={n.id} className="py-5">
                <article aria-labelledby={`note-${n.id}`}>
                  <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                    <time dateTime={n.published_at} className="text-slate-500">{noteDate(n.published_at)}</time>
                    <span className="font-medium text-brand-800">{RELEASE_CATEGORY_LABELS[n.category]}</span>
                    {n.audience !== "all" && <span className="text-slate-500">Pour les {AUDIENCE_SHORT[n.audience].toLowerCase()}</span>}
                  </p>
                  <h3 id={`note-${n.id}`} className="mt-1 text-lg font-semibold leading-snug text-slate-900">{n.title}</h3>
                  {n.body.trim() && <SimpleMarkdown source={n.body} className="mt-2 text-pretty text-[15px] leading-relaxed text-slate-600" />}
                </article>
              </li>
            ))}
          </ol>
        </Section>
      )}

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
            {/* Liste compacte et datée : une ligne de titre par nouveauté, sans compteur */}
            <ol className="space-y-10">
              {days.map((d, di) => (
                <li key={d.date}>
                  <h3 id={`jour-${d.date}`} className="flex scroll-mt-28 items-center gap-3 border-b border-slate-200 pb-2 text-lg font-semibold text-slate-900">
                    <Alveole tone={di === 0 ? "beacon" : "night"} outline={di !== 0} className="h-5 w-4" />
                    <time dateTime={d.date}>{longDate(d.date)}</time>
                  </h3>
                  <ul className="divide-y divide-slate-100">
                    {d.items.map((it) => (
                      <li key={it.title} className="grid gap-x-6 gap-y-1 py-3 sm:grid-cols-[11rem_1fr]">
                        <CategoryLabel category={it.category} />
                        <div className="min-w-0">
                          <h4 className="font-semibold leading-snug text-slate-900">{it.title}</h4>
                          <p className="mt-0.5 text-pretty text-[15px] leading-relaxed text-slate-600">{it.text}</p>
                        </div>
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
          lead="Ces vérifications restent à brancher sur un prestataire ou un éditeur. Elles ne sont pas proposées tant qu'elles ne fonctionnent pas."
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
          { href: "/securite", title: "Sécurité et données", text: "Comment vos comptes et vos données sont protégés." },
          { href: "/questions", title: "Questions fréquentes", text: "Prix, données, partenaires : les réponses courtes aux questions qu'on nous pose." },
        ]}
      />
    </SiteShell>
  );
}
