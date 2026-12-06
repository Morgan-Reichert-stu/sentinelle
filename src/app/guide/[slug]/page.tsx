import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { ArrowLeft, ArrowRight, Check, ExternalLink, Globe, Lock, Mail, MessageSquare, Paperclip, Phone, Siren, X } from "lucide-react";
import { GuideFooterCta, GuideHeader, GuideIcon } from "@/components/guide/learn-more-link";
import {
  GUIDE_SITUATIONS,
  GUIDE_TONES,
  getSituation,
  relatedSituations,
  type GuideCompare,
  type GuideExample,
  type GuideSituation,
  type Seg,
} from "@/core/guide/situations";
import { cn } from "@/lib/utils";

/**
 * FICHE PUBLIQUE DU GUIDE « QUE FAIRE SI… ? » (sans connexion).
 * Ordre pensé pour un dirigeant sur téléphone : reconnaître → exemple illustré → agir → prévenir.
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

export default async function GuideSituationPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const s = getSituation(slug);
  if (!s) notFound();
  const tone = GUIDE_TONES[s.tone];
  const isScript = s.example.kind === "call";

  return (
    <div className="min-h-screen bg-surface-2/60">
      <GuideHeader />

      <main className="mx-auto max-w-3xl space-y-6 px-4 pb-16 pt-6 sm:px-6 sm:pt-10">
        <Link href="/guide" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-brand-700">
          <ArrowLeft className="h-4 w-4" aria-hidden /> Toutes les situations
        </Link>

        {/* En-tête */}
        <section className={cn("enter rounded-3xl p-6 ring-1 sm:p-8", tone.soft, tone.ring)}>
          <div className="flex items-start gap-4 sm:gap-5">
            <span className={cn("pop flex h-16 w-16 shrink-0 items-center justify-center rounded-full sm:h-20 sm:w-20", tone.circle)}>
              <GuideIcon name={s.icon} className="h-8 w-8 sm:h-10 sm:w-10" />
            </span>
            <div className="min-w-0">
              <p className={cn("text-sm font-bold uppercase tracking-wide", tone.text)}>
                <span aria-hidden>{s.emoji} </span>
                {s.shortTitle}
              </p>
              <h1 className="mt-1 text-2xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-4xl">{s.title}</h1>
              <p className="mt-2 text-base text-slate-700 sm:text-lg">{s.oneLiner}</p>
            </div>
          </div>
          <a href="#agir" className="mt-5 inline-flex items-center gap-2 rounded-full bg-slate-900 px-5 py-3 text-base font-bold text-white hover:bg-slate-800">
            Que faire maintenant ? <ArrowRight className="h-5 w-5" aria-hidden />
          </a>
        </section>

        {/* Comment la reconnaître */}
        <Section id="reconnaitre" emoji="🔍" title="Comment la reconnaître">
          <ul className="stagger grid gap-2.5 sm:grid-cols-2">
            {s.signs.map((sign) => (
              <li key={sign.text} className="flex items-center gap-3 rounded-2xl bg-white p-4 ring-1 ring-slate-200">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-100 text-2xl" aria-hidden>
                  {sign.emoji}
                </span>
                <span className="text-base font-medium leading-snug text-slate-800">{sign.text}</span>
              </li>
            ))}
          </ul>
        </Section>

        {/* Exemple illustré */}
        <Section
          id="exemple"
          emoji={isScript ? "🗣️" : "👀"}
          title={isScript ? "Ce qu'il faut dire à la banque" : "À quoi ça ressemble"}
          subtitle={isScript ? "Les mots importants sont surlignés." : "Exemple inventé. Les pièges sont surlignés et numérotés."}
        >
          <div className="grid gap-4 md:grid-cols-[1.25fr_1fr] md:items-start">
            <ExampleMock example={s.example} script={isScript} />
            <ol className="space-y-2.5" aria-label={isScript ? "Points clés" : "Les indices"}>
              {s.example.flags.map((f) => (
                <li key={f.n} className="flex items-start gap-3 rounded-2xl bg-white p-3.5 ring-1 ring-slate-200">
                  <FlagNumber n={f.n} script={isScript} large />
                  <span>
                    <span className="block text-base font-bold text-slate-900">{f.title}</span>
                    <span className="block text-sm leading-relaxed text-slate-600">{f.detail}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
          {s.compare && <CompareCard compare={s.compare} />}
        </Section>

        {/* Que faire maintenant */}
        <Section id="agir" emoji="✅" title="Que faire maintenant">
          <ol className="space-y-3">
            {s.steps.map((step, i) =>
              i === 0 ? (
                <li key={step.text} className="pop flex items-start gap-4 rounded-3xl bg-red-600 p-5 text-white shadow-lg shadow-red-600/20 sm:p-6">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-2xl font-extrabold text-red-700" aria-hidden>
                    1
                  </span>
                  <span>
                    <span className="block text-xs font-bold uppercase tracking-wide text-red-100">D&apos;abord</span>
                    <span className="sr-only">Étape 1 : </span>
                    <span className="block text-xl font-extrabold leading-snug sm:text-2xl">{step.text}</span>
                    {step.detail && <span className="mt-1 block text-base text-red-50">{step.detail}</span>}
                  </span>
                </li>
              ) : (
                <li key={step.text} className="flex items-start gap-4 rounded-3xl bg-white p-5 ring-1 ring-slate-200">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xl font-bold text-white" aria-hidden>
                    {i + 1}
                  </span>
                  <span>
                    <span className="sr-only">Étape {i + 1} : </span>
                    <span className="block text-lg font-bold leading-snug text-slate-900">{step.text}</span>
                    {step.detail && <span className="mt-0.5 block text-base text-slate-600">{step.detail}</span>}
                  </span>
                </li>
              ),
            )}
          </ol>

          {s.consoleLink && (
            <div className="mt-4 flex flex-col gap-3 rounded-3xl bg-white p-5 ring-2 ring-red-200 sm:flex-row sm:items-center">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-700">
                <Siren className="h-6 w-6" aria-hidden />
              </span>
              <span className="flex-1 text-base text-slate-700">
                <strong className="text-slate-900">Client Sentinelle ?</strong> Le parcours d&apos;urgence vous guide pas à pas, chrono en main, et prépare le dossier pour la banque, la
                plainte et l&apos;assureur.
              </span>
              <Link href={s.consoleLink.href} className="inline-flex items-center justify-center gap-2 rounded-full bg-red-600 px-5 py-3 text-base font-bold text-white hover:bg-red-700">
                <Lock className="h-4 w-4" aria-hidden /> {s.consoleLink.label}
              </Link>
            </div>
          )}
        </Section>

        {/* Pour l'éviter */}
        <Section id="eviter" emoji="🛡️" title="Pour l'éviter la prochaine fois">
          <ul className="stagger grid gap-3 sm:grid-cols-3">
            {s.tips.map((tip) => (
              <li key={tip.title} className="rounded-3xl bg-white p-5 ring-1 ring-slate-200">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-teal-50 text-2xl" aria-hidden>
                  {tip.emoji}
                </span>
                <span className="mt-3 block text-lg font-bold text-slate-900">{tip.title}</span>
                <span className="mt-1 block text-sm leading-relaxed text-slate-600">{tip.text}</span>
              </li>
            ))}
          </ul>
        </Section>

        {/* Aide officielle */}
        <Section id="aide" emoji="🇫🇷" title="Aide officielle et gratuite">
          <ul className="grid gap-2.5 sm:grid-cols-2">
            {s.officialLinks.map((l) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-full items-center gap-3 rounded-2xl bg-white p-4 text-base font-semibold text-brand-700 ring-1 ring-slate-200 hover:ring-brand-300"
                >
                  <ExternalLink className="h-5 w-5 shrink-0" aria-hidden />
                  <span>
                    {l.label}
                    <span className="sr-only"> (nouvel onglet)</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </Section>

        {/* Situations proches */}
        <RelatedSituations situation={s} />

        <GuideFooterCta />
      </main>
    </div>
  );
}

/* ─────────────────────────── Blocs ─────────────────────────── */

function Section({ id, emoji, title, subtitle, children }: { id: string; emoji: string; title: string; subtitle?: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-6 space-y-4">
      <div>
        <h2 id={`${id}-title`} className="flex items-center gap-2.5 text-2xl font-bold tracking-tight text-slate-900">
          <span className="text-3xl" aria-hidden>
            {emoji}
          </span>
          {title}
        </h2>
        {subtitle && <p className="mt-1 text-sm text-slate-600">{subtitle}</p>}
      </div>
      {children}
    </section>
  );
}

function FlagNumber({ n, script, large }: { n: number; script?: boolean; large?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white",
        script ? "bg-brand-600" : "bg-red-600",
        large ? "h-8 w-8 text-base" : "ml-0.5 h-5 w-5 align-super text-[11px]",
      )}
      aria-hidden
    >
      {n}
    </span>
  );
}

/** Texte avec passages surlignés : surlignage + numéro + texte lu par les lecteurs d'écran (jamais la couleur seule). */
function Segs({ segs, script }: { segs: Seg[]; script?: boolean }) {
  return (
    <>
      {segs.map((seg, i) =>
        typeof seg === "string" ? (
          <span key={i}>{seg}</span>
        ) : (
          <span key={i} className="whitespace-normal">
            <mark
              className={cn(
                "rounded px-1 py-0.5 font-semibold text-slate-900 [box-decoration-break:clone]",
                script ? "bg-brand-100 ring-1 ring-brand-300" : "bg-yellow-200 ring-1 ring-red-400",
              )}
            >
              {seg.t}
            </mark>
            <FlagNumber n={seg.flag} script={script} />
            <span className="sr-only"> ({script ? "point clé" : "indice"} {seg.flag})</span>
          </span>
        ),
      )}
    </>
  );
}

function ExampleMock({ example: e, script }: { example: GuideExample; script: boolean }) {
  if (e.kind === "sms") {
    return (
      <figure className="mx-auto w-full max-w-sm rounded-[2rem] bg-slate-900 p-3 shadow-xl" aria-label="Exemple de SMS">
        <div className="rounded-[1.5rem] bg-slate-50 px-4 pb-6 pt-4">
          <div className="flex flex-col items-center gap-1 border-b border-slate-200 pb-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-300 text-slate-600">
              <MessageSquare className="h-5 w-5" aria-hidden />
            </span>
            <span className="text-sm font-semibold text-slate-800">
              <Segs segs={e.from} />
            </span>
            <span className="text-[11px] text-slate-500">SMS · aujourd&apos;hui 09:12</span>
          </div>
          <div className="mt-4 max-w-[90%] space-y-2 rounded-2xl rounded-bl-md bg-white p-3.5 text-[15px] leading-relaxed text-slate-800 shadow-sm ring-1 ring-slate-200">
            {e.body.map((p, i) => (
              <p key={i}>
                <Segs segs={p} />
              </p>
            ))}
          </div>
        </div>
      </figure>
    );
  }

  if (e.kind === "call") {
    return (
      <figure className="rounded-3xl bg-white p-5 ring-1 ring-slate-200" aria-label="Exemple de phrase à dire">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-600 text-white">
            <Phone className="h-5 w-5" aria-hidden />
          </span>
          <span className="text-sm font-semibold text-slate-700">
            <Segs segs={e.from} />
          </span>
        </div>
        <div className="mt-4 space-y-3 rounded-2xl rounded-tl-md bg-brand-50 p-4 text-lg leading-relaxed text-slate-900">
          {e.body.map((p, i) => (
            <p key={i}>
              <Segs segs={p} script={script} />
            </p>
          ))}
        </div>
      </figure>
    );
  }

  if (e.kind === "website") {
    return (
      <figure className="overflow-hidden rounded-3xl bg-white shadow-lg ring-1 ring-slate-200" aria-label="Exemple de faux site">
        <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-100 px-3 py-2.5">
          <Globe className="h-4 w-4 shrink-0 text-slate-500" aria-hidden />
          <span className="min-w-0 flex-1 truncate rounded-full bg-white px-3 py-1 font-mono text-[13px] text-slate-700 ring-1 ring-slate-200">
            <Segs segs={e.from} />
          </span>
        </div>
        <div className="space-y-3 p-5 text-[15px] text-slate-800">
          {e.body.map((p, i) => (
            <p key={i} className={i === 0 ? "text-lg font-bold text-slate-900" : "leading-relaxed"}>
              <Segs segs={p} />
            </p>
          ))}
          {e.button && (
            <span className="inline-flex rounded-xl bg-slate-800 px-4 py-2.5 text-sm font-semibold text-white">
              <Segs segs={e.button} />
            </span>
          )}
        </div>
      </figure>
    );
  }

  // Mail : fenêtre générique (ne ressemble à aucune messagerie réelle)
  return (
    <figure className="overflow-hidden rounded-3xl bg-white shadow-lg ring-1 ring-slate-200" aria-label="Exemple de mail">
      <div className="flex items-center gap-2 bg-slate-800 px-4 py-2.5 text-sm font-semibold text-white">
        <Mail className="h-4 w-4" aria-hidden /> Messagerie
      </div>
      <dl className="space-y-1.5 border-b border-slate-200 px-4 py-3 text-sm">
        <div className="flex flex-wrap gap-x-2">
          <dt className="w-12 shrink-0 text-slate-500">De</dt>
          <dd className="min-w-0 break-words text-slate-800">
            {e.fromName && <span className="font-semibold">{e.fromName} </span>}
            <span className="text-slate-600">
              &lt;
              <Segs segs={e.from} />
              &gt;
            </span>
          </dd>
        </div>
        {e.subject && (
          <div className="flex flex-wrap gap-x-2">
            <dt className="w-12 shrink-0 text-slate-500">Objet</dt>
            <dd className="min-w-0 font-semibold text-slate-900">
              <Segs segs={e.subject} />
            </dd>
          </div>
        )}
      </dl>
      <div className="space-y-3 px-4 py-4 text-[15px] leading-relaxed text-slate-800">
        {e.body.map((p, i) => (
          <p key={i}>
            <Segs segs={p} />
          </p>
        ))}
        {e.button && (
          <span className="inline-flex rounded-xl bg-slate-800 px-4 py-2.5 text-sm font-semibold text-white">
            <Segs segs={e.button} />
          </span>
        )}
        {e.attachment && (
          <span className="flex w-fit items-center gap-2 rounded-xl bg-slate-100 px-3 py-2 text-sm text-slate-700 ring-1 ring-slate-200">
            <Paperclip className="h-4 w-4" aria-hidden />
            <Segs segs={e.attachment} />
          </span>
        )}
      </div>
    </figure>
  );
}

/** Avant / après : le vrai et le faux côte à côte, la lettre qui change surlignée. */
function CompareCard({ compare: c }: { compare: GuideCompare }) {
  const render = (segs: Seg[], good: boolean) =>
    segs.map((seg, i) =>
      typeof seg === "string" ? (
        <span key={i}>{seg}</span>
      ) : (
        <mark key={i} className={cn("rounded px-0.5 font-extrabold underline decoration-2 underline-offset-4", good ? "bg-teal-100 text-teal-900" : "bg-red-100 text-red-800")}>
          {seg.t}
        </mark>
      ),
    );
  return (
    <figure className="rounded-3xl bg-white p-5 ring-1 ring-slate-200">
      <figcaption className="text-base font-bold text-slate-900">
        <span aria-hidden>🔎 </span>Repérez la différence : {c.label.toLowerCase()}
      </figcaption>
      <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
        <div className="rounded-2xl bg-teal-50 p-4 ring-1 ring-teal-200">
          <p className="flex items-center gap-1.5 text-sm font-bold text-teal-800">
            <Check className="h-4 w-4" aria-hidden /> Le vrai
          </p>
          <p className="mt-1.5 break-all font-mono text-lg text-slate-900 sm:text-xl">{render(c.real, true)}</p>
        </div>
        <div className="rounded-2xl bg-red-50 p-4 ring-1 ring-red-200">
          <p className="flex items-center gap-1.5 text-sm font-bold text-red-700">
            <X className="h-4 w-4" aria-hidden /> Le faux
          </p>
          <p className="mt-1.5 break-all font-mono text-lg text-slate-900 sm:text-xl">{render(c.fake, false)}</p>
        </div>
      </div>
      <p className="mt-3 text-sm text-slate-600">{c.explain}</p>
    </figure>
  );
}

function RelatedSituations({ situation }: { situation: GuideSituation }) {
  const related = relatedSituations(situation);
  if (!related.length) return null;
  return (
    <Section id="proches" emoji="🧭" title="Situations proches">
      <ul className="grid gap-3 sm:grid-cols-3">
        {related.map((r) => {
          const t = GUIDE_TONES[r.tone];
          return (
            <li key={r.slug}>
              <Link href={`/guide/${r.slug}`} className="group flex h-full items-center gap-3 rounded-3xl bg-white p-4 ring-1 ring-slate-200 hover:ring-brand-300">
                <span className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-full", t.circle)}>
                  <GuideIcon name={r.icon} className="h-5 w-5" />
                </span>
                <span className="flex-1 text-base font-bold leading-snug text-slate-900">{r.shortTitle}</span>
                <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-brand-700" aria-hidden />
              </Link>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
