import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { Alveole, Callout, HexList, InPageToc, InShort, NextSteps, Section, SectionTitle } from "@/components/site/kit";
import { PageHero, SiteShell } from "@/components/site/site-shell";
import { CluesArt } from "@/components/guide/illustrations";
import { GUIDE_SITUATIONS, getSituation, relatedSituations, type GuideExample, type Seg } from "@/core/guide/situations";

/**
 * FICHE PUBLIQUE DU GUIDE « QUE FAIRE SI… ? » (sans connexion).
 * Ordre : en bref → à faire tout de suite → reconnaître → exemple → agir → éviter → ressources → situations proches.
 * Contenu : src/core/guide/situations.ts (exemples génériques, aucune donnée de la démo).
 */

export const dynamicParams = false;

export function generateStaticParams() {
  return GUIDE_SITUATIONS.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const s = getSituation(slug);
  if (!s) return {};
  return { title: `${s.shortTitle} : que faire ?`, description: `${s.oneLiner} Comment la reconnaître et quoi faire, étape par étape.` };
}

/** Texte d'un exemple : passages suspects surlignés, avec leur numéro d'indice. */
function Segs({ segs }: { segs: Seg[] }) {
  return (
    <>
      {segs.map((seg, i) =>
        typeof seg === "string" ? (
          <span key={i}>{seg}</span>
        ) : (
          <mark key={i} className="rounded-sm bg-beacon-100 px-0.5 text-slate-900 underline decoration-beacon-500 decoration-2 underline-offset-4">
            {seg.t}
            <sup className="ml-0.5 text-[11px] font-bold text-beacon-700">{seg.flag}</sup>
            <span className="sr-only"> (indice {seg.flag})</span>
          </mark>
        ),
      )}
    </>
  );
}

const EXAMPLE_LABEL: Record<GuideExample["kind"], string> = { email: "Mail", sms: "SMS", call: "Appel téléphonique", website: "Site internet" };

const TOC = [
  { href: "#reconnaitre", label: "Comment la reconnaître" },
  { href: "#exemple", label: "Un exemple commenté" },
  { href: "#agir", label: "Que faire maintenant" },
  { href: "#eviter", label: "Pour l'éviter" },
  { href: "#ressources", label: "Ressources officielles" },
];

export default async function GuideSituationPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const s = getSituation(slug);
  if (!s) notFound();
  const ex = s.example;
  const [first] = s.steps;
  const related = relatedSituations(s);

  return (
    <SiteShell>
      <PageHero title={s.title} lead={s.oneLiner} updated="7 décembre 2026" art={<CluesArt example={ex} />}>
        <nav aria-label="Fil d'Ariane" className="mt-8 text-[15px]">
          <Link href="/guide" className="inline-flex min-h-11 items-center gap-2 font-medium text-white underline decoration-brand-300 underline-offset-4 hover:decoration-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
            <ArrowLeft className="h-4 w-4" aria-hidden /> Toutes les situations du guide
          </Link>
        </nav>
      </PageHero>

      <Section>
        <div className="grid gap-10 lg:grid-cols-[1fr_15rem] lg:gap-16">
          <div className="min-w-0 max-w-2xl space-y-6">
            <InShort
              items={[
                <><span className="font-semibold text-slate-900">Le signe à repérer :</span> {lowerFirst(s.signs[0].text)}.</>,
                <><span className="font-semibold text-slate-900">Le premier geste :</span> {lowerFirst(first.text)}</>,
                <><span className="font-semibold text-slate-900">Pour l&apos;éviter :</span> {lowerFirst(s.tips[0].text)}</>,
              ]}
            />
            <Callout tone="alert" title="À faire tout de suite">
              <p className="font-semibold text-slate-900">{first.text}</p>
              {first.detail && <p className="mt-1">{first.detail}</p>}
            </Callout>
          </div>
          <div className="lg:row-span-2">
            <InPageToc items={TOC} />
          </div>
        </div>
      </Section>

      <Section id="reconnaitre" tone="sky" labelledBy="reconnaitre-titre" narrow>
        <SectionTitle id="reconnaitre-titre" title="Comment la reconnaître" lead="Un seul de ces signes suffit pour prendre le temps de vérifier." />
        <HexList className="mt-8 text-lg" items={s.signs.map((x) => x.text)} />
      </Section>

      <Section id="exemple" labelledBy="exemple-titre" narrow>
        <SectionTitle id="exemple-titre" title="Un exemple commenté" lead="Exemple inventé pour apprendre. Les passages suspects sont surlignés et numérotés." />

        <figure className="mt-8 overflow-hidden rounded-2xl border border-slate-300 bg-white shadow-[0_12px_32px_-24px_rgba(13,37,86,0.45)]">
          <figcaption className="border-b border-slate-200 bg-slate-50 px-5 py-2.5 text-sm font-semibold text-slate-700">{EXAMPLE_LABEL[ex.kind]}</figcaption>
          <div className="space-y-3 px-5 py-5 text-[15px] leading-relaxed text-slate-800">
            <dl className="space-y-1.5 border-b border-slate-100 pb-3 text-sm">
              <div className="flex gap-2">
                <dt className="w-16 shrink-0 text-slate-600">{ex.kind === "website" ? "Adresse" : ex.kind === "call" ? "Appel" : "De"}</dt>
                <dd className="min-w-0 break-words">
                  {ex.fromName && <span className="mr-1">{ex.fromName}</span>}
                  <span className="font-mono text-[13px]">&lt;<Segs segs={ex.from} />&gt;</span>
                </dd>
              </div>
              {ex.subject && (
                <div className="flex gap-2">
                  <dt className="w-16 shrink-0 text-slate-600">Objet</dt>
                  <dd className="min-w-0 font-medium"><Segs segs={ex.subject} /></dd>
                </div>
              )}
            </dl>
            {ex.body.map((p, i) => <p key={i}><Segs segs={p} /></p>)}
            {ex.button && <p><span className="inline-block rounded-md border border-slate-300 px-3 py-1 text-sm"><Segs segs={ex.button} /></span></p>}
            {ex.attachment && <p className="text-sm text-slate-600">Pièce jointe : <Segs segs={ex.attachment} /></p>}
          </div>
        </figure>

        <h3 className="mt-10 text-xl font-semibold text-slate-900">Les indices</h3>
        <ol className="mt-4 space-y-4">
          {ex.flags.map((f, i) => (
            <li key={f.n} className="flex gap-3 leading-relaxed">
              <Alveole tone={i === 0 ? "beacon" : "night"} className="h-8 w-7 text-sm font-bold">
                <span className={i === 0 ? "text-brand-900" : "text-white"}>{f.n}</span>
              </Alveole>
              <span className="pt-0.5 text-slate-700"><span className="font-semibold text-slate-900">{f.title}.</span> {f.detail}</span>
            </li>
          ))}
        </ol>

        {s.compare && (
          <div className="mt-10">
            <h3 className="text-xl font-semibold text-slate-900">{s.compare.label}</h3>
            <dl className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-verified/30 bg-verified-bg p-4">
                <dt className="text-sm font-semibold text-verified">Le vrai</dt>
                <dd className="mt-1 break-all font-mono text-[15px] text-slate-900"><Segs segs={s.compare.real} /></dd>
              </div>
              <div className="rounded-xl border border-alert/30 bg-alert-bg p-4">
                <dt className="text-sm font-semibold text-alert">Le faux</dt>
                <dd className="mt-1 break-all font-mono text-[15px] text-slate-900"><Segs segs={s.compare.fake} /></dd>
              </div>
            </dl>
            <p className="mt-3 text-slate-700">{s.compare.explain}</p>
          </div>
        )}
      </Section>

      <Section id="agir" tone="sky" labelledBy="agir-titre" narrow>
        <SectionTitle id="agir-titre" title="Que faire maintenant" lead="Dans cet ordre. Vérifier n'est jamais une faute." />
        <ol className="mt-8 space-y-4">
          {s.steps.map((st, i) => (
            <li key={st.text} className="flex gap-4 rounded-2xl border border-brand-100 bg-white p-5">
              <Alveole tone={i === 0 ? "beacon" : "brand"} className="h-10 w-9 text-base font-semibold">
                <span className={i === 0 ? "text-brand-900" : "text-white"}>{i + 1}</span>
              </Alveole>
              <div className="pt-1">
                <p className="text-lg font-semibold text-slate-900">{st.text}</p>
                {st.detail && <p className="mt-1 leading-relaxed text-slate-700">{st.detail}</p>}
              </div>
            </li>
          ))}
        </ol>
        {s.consoleLink && (
          <div className="mt-8">
            <Callout title="Vous utilisez déjà Sentinelle ?">
              <Link href={s.consoleLink.href} className="font-semibold text-brand-700 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-brand-700">
                {s.consoleLink.label}
              </Link>{" "}
              (connexion requise) : il prépare le dossier à envoyer à votre banque et à joindre à la plainte.
            </Callout>
          </div>
        )}
      </Section>

      <Section id="eviter" labelledBy="eviter-titre" narrow>
        <SectionTitle id="eviter-titre" title="Pour l'éviter la prochaine fois" />
        <ul className="mt-8 grid gap-4 sm:grid-cols-3">
          {s.tips.map((t) => (
            <li key={t.title}>
              <Callout tone="tip" title={t.title}>{t.text}</Callout>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="ressources" tone="sky" labelledBy="ressources-titre" narrow>
        <SectionTitle id="ressources-titre" title="Ressources officielles" lead="Des services publics gratuits, pour être aidé et porter plainte." />
        <ul className="mt-6 space-y-2">
          {s.officialLinks.map((l) => (
            <li key={l.href}>
              <a
                href={l.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-1.5 font-medium text-brand-700 underline underline-offset-4 hover:text-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700"
              >
                {l.label}
                <ExternalLink className="h-4 w-4" aria-hidden />
                <span className="sr-only"> (s&apos;ouvre dans un nouvel onglet)</span>
              </a>
            </li>
          ))}
        </ul>
      </Section>

      <NextSteps
        title="Situations proches"
        items={(related.length ? related : GUIDE_SITUATIONS.filter((r) => r.slug !== s.slug)).slice(0, 3).map((r) => ({ href: `/guide/${r.slug}`, title: r.shortTitle, text: r.oneLiner }))}
      />
    </SiteShell>
  );
}

function lowerFirst(t: string) {
  return t.charAt(0).toLowerCase() + t.slice(1);
}
