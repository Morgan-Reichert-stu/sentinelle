import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ExternalLink } from "lucide-react";
import { GuideFooterCta, GuideHeader } from "@/components/guide/learn-more-link";
import { GUIDE_SITUATIONS, getSituation, relatedSituations, type GuideExample, type Seg } from "@/core/guide/situations";

/**
 * FICHE PUBLIQUE DU GUIDE « QUE FAIRE SI… ? » (sans connexion), au format document :
 * une colonne de lecture, une hiérarchie typographique nette, peu de couleur.
 * Ordre : en bref → reconnaître → exemple → agir → prévenir → ressources.
 */

export const dynamicParams = false;

export function generateStaticParams() {
  return GUIDE_SITUATIONS.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const s = getSituation(slug);
  if (!s) return {};
  return { title: `${s.shortTitle} : que faire ?`, description: s.oneLiner };
}

/** Texte d'un exemple : passages suspects surlignés, avec leur numéro d'indice. */
function Segs({ segs }: { segs: Seg[] }) {
  return (
    <>
      {segs.map((seg, i) =>
        typeof seg === "string" ? (
          <span key={i}>{seg}</span>
        ) : (
          <mark key={i} className="rounded-sm bg-amber-100 px-0.5 text-slate-900">
            {seg.t}
            <sup className="ml-0.5 text-[10px] font-semibold text-amber-800">{seg.flag}</sup>
            <span className="sr-only"> (indice {seg.flag})</span>
          </mark>
        ),
      )}
    </>
  );
}

const EXAMPLE_LABEL: Record<GuideExample["kind"], string> = { email: "Mail", sms: "SMS", call: "Appel téléphonique", website: "Site internet" };

export default async function GuideSituationPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const s = getSituation(slug);
  if (!s) notFound();
  const ex = s.example;
  const [first, ...rest] = s.steps;

  return (
    <div className="min-h-screen bg-white">
      <GuideHeader />

      <main className="mx-auto max-w-2xl px-5 pb-20 pt-8 sm:px-6 sm:pt-12">
        <nav aria-label="Fil d'Ariane" className="text-sm text-slate-500">
          <Link href="/guide" className="inline-flex items-center gap-1.5 hover:text-slate-900">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Guide « Que faire si… ? »
          </Link>
        </nav>

        <article className="mt-6">
          {/* Titre */}
          <header className="border-b border-slate-200 pb-6">
            <p className="text-sm font-medium text-slate-500">{s.shortTitle}</p>
            <h1 className="mt-1 text-3xl font-semibold leading-tight tracking-tight text-slate-900 sm:text-[34px]">{s.title}</h1>
            <p className="mt-3 text-lg leading-relaxed text-slate-600">{s.oneLiner}</p>
          </header>

          {/* En bref : la première chose à faire */}
          {first && (
            <aside className="mt-8 border-l-4 border-red-600 bg-red-50/60 py-4 pl-5 pr-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-red-700">À faire tout de suite</p>
              <p className="mt-1 text-base font-semibold text-slate-900">{first.text}</p>
              {first.detail && <p className="mt-1 text-sm leading-relaxed text-slate-700">{first.detail}</p>}
            </aside>
          )}

          {/* Sommaire */}
          <nav aria-label="Sommaire" className="mt-8 text-sm">
            <p className="font-semibold text-slate-900">Sur cette page</p>
            <ol className="mt-2 space-y-1 text-slate-600">
              {[
                ["reconnaitre", "Comment la reconnaître"],
                ["exemple", "Un exemple"],
                ["agir", "Que faire maintenant"],
                ["eviter", "Pour l'éviter"],
                ["ressources", "Ressources officielles"],
              ].map(([id, label], i) => (
                <li key={id}>
                  <a href={`#${id}`} className="hover:text-brand-700 hover:underline">{i + 1}. {label}</a>
                </li>
              ))}
            </ol>
          </nav>

          {/* 1. Reconnaître */}
          <section id="reconnaitre" className="mt-12 scroll-mt-6">
            <h2 className="text-xl font-semibold text-slate-900">1. Comment la reconnaître</h2>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-base leading-relaxed text-slate-700 marker:text-slate-400">
              {s.signs.map((x) => <li key={x.text}>{x.text}</li>)}
            </ul>
          </section>

          {/* 2. Exemple */}
          <section id="exemple" className="mt-12 scroll-mt-6">
            <h2 className="text-xl font-semibold text-slate-900">2. Un exemple</h2>
            <p className="mt-2 text-sm text-slate-500">Exemple inventé. Les passages suspects sont surlignés et numérotés.</p>

            <figure className="mt-4 overflow-hidden rounded-lg border border-slate-300">
              <figcaption className="border-b border-slate-200 bg-slate-50 px-4 py-2 text-xs font-medium uppercase tracking-wider text-slate-500">
                {EXAMPLE_LABEL[ex.kind]}
              </figcaption>
              <div className="space-y-3 px-4 py-4 text-[15px] leading-relaxed text-slate-800">
                <dl className="space-y-1 border-b border-slate-100 pb-3 text-sm">
                  <div className="flex gap-2">
                    <dt className="w-14 shrink-0 text-slate-500">{ex.kind === "website" ? "Adresse" : ex.kind === "call" ? "Appel" : "De"}</dt>
                    <dd className="min-w-0 break-words">{ex.fromName && <span className="mr-1">{ex.fromName}</span>}<span className="font-mono text-[13px]">&lt;<Segs segs={ex.from} />&gt;</span></dd>
                  </div>
                  {ex.subject && (
                    <div className="flex gap-2">
                      <dt className="w-14 shrink-0 text-slate-500">Objet</dt>
                      <dd className="min-w-0 font-medium"><Segs segs={ex.subject} /></dd>
                    </div>
                  )}
                </dl>
                {ex.body.map((p, i) => <p key={i}><Segs segs={p} /></p>)}
                {ex.button && <p><span className="inline-block rounded border border-slate-300 px-3 py-1 text-sm"><Segs segs={ex.button} /></span></p>}
                {ex.attachment && <p className="text-sm text-slate-600">Pièce jointe : <Segs segs={ex.attachment} /></p>}
              </div>
            </figure>

            <h3 className="mt-6 text-base font-semibold text-slate-900">Les indices</h3>
            <ol className="mt-3 space-y-3">
              {ex.flags.map((f) => (
                <li key={f.n} className="flex gap-3 text-[15px] leading-relaxed">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-100 text-[11px] font-semibold text-amber-900">{f.n}</span>
                  <span className="text-slate-700"><span className="font-semibold text-slate-900">{f.title}.</span> {f.detail}</span>
                </li>
              ))}
            </ol>

            {s.compare && (
              <>
                <h3 className="mt-8 text-base font-semibold text-slate-900">{s.compare.label}</h3>
                <table className="mt-3 w-full border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-300 text-left text-slate-500">
                      <th className="py-2 pr-4 font-medium">Le vrai</th>
                      <th className="py-2 font-medium">Le faux</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-slate-200 align-top">
                      <td className="break-all py-3 pr-4 font-mono text-[13px] text-slate-900"><Segs segs={s.compare.real} /></td>
                      <td className="break-all py-3 font-mono text-[13px] text-slate-900"><Segs segs={s.compare.fake} /></td>
                    </tr>
                  </tbody>
                </table>
                <p className="mt-2 text-sm text-slate-600">{s.compare.explain}</p>
              </>
            )}
          </section>

          {/* 3. Agir */}
          <section id="agir" className="mt-12 scroll-mt-6">
            <h2 className="text-xl font-semibold text-slate-900">3. Que faire maintenant</h2>
            <ol className="mt-4 space-y-5">
              {[first, ...rest].filter(Boolean).map((st, i) => (
                <li key={st!.text} className="flex gap-4">
                  <span className={i === 0 ? "flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-900 text-sm font-semibold text-white" : "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-slate-300 text-sm font-semibold text-slate-700"}>{i + 1}</span>
                  <div className="pt-0.5">
                    <p className="text-base font-semibold text-slate-900">{st!.text}</p>
                    {st!.detail && <p className="mt-1 text-[15px] leading-relaxed text-slate-600">{st!.detail}</p>}
                  </div>
                </li>
              ))}
            </ol>
            {s.consoleLink && (
              <p className="mt-6 text-[15px] text-slate-700">
                Client Sentinelle ?{" "}
                <Link href={s.consoleLink.href} className="font-semibold text-brand-700 underline underline-offset-2">{s.consoleLink.label}</Link>
              </p>
            )}
          </section>

          {/* 4. Éviter */}
          <section id="eviter" className="mt-12 scroll-mt-6">
            <h2 className="text-xl font-semibold text-slate-900">4. Pour l&apos;éviter</h2>
            <ul className="mt-4 space-y-4">
              {s.tips.map((t) => (
                <li key={t.title} className="border-l-2 border-slate-200 pl-4">
                  <p className="text-base font-semibold text-slate-900">{t.title}</p>
                  <p className="mt-0.5 text-[15px] leading-relaxed text-slate-600">{t.text}</p>
                </li>
              ))}
            </ul>
          </section>

          {/* 5. Ressources */}
          <section id="ressources" className="mt-12 scroll-mt-6">
            <h2 className="text-xl font-semibold text-slate-900">5. Ressources officielles</h2>
            <ul className="mt-4 space-y-2">
              {s.officialLinks.map((l) => (
                <li key={l.href}>
                  <a href={l.href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-[15px] font-medium text-brand-700 underline underline-offset-2">
                    {l.label} <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                  </a>
                </li>
              ))}
            </ul>
          </section>

          {/* Situations proches */}
          {relatedSituations(s).length > 0 && (
            <section className="mt-12 border-t border-slate-200 pt-8">
              <h2 className="text-base font-semibold text-slate-900">Situations proches</h2>
              <ul className="mt-3 divide-y divide-slate-100">
                {relatedSituations(s).map((r) => (
                  <li key={r.slug}>
                    <Link href={`/guide/${r.slug}`} className="group flex items-center justify-between gap-4 py-3">
                      <span>
                        <span className="block text-[15px] font-medium text-slate-900 group-hover:text-brand-700">{r.title}</span>
                        <span className="block text-sm text-slate-500">{r.oneLiner}</span>
                      </span>
                      <ArrowRight className="h-4 w-4 shrink-0 text-slate-300 group-hover:text-brand-700" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </article>

        <div className="mt-14">
          <GuideFooterCta />
        </div>
      </main>
    </div>
  );
}
