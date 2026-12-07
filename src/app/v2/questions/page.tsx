import type { Metadata } from "next";
import Link from "next/link";
import { Shell } from "@/components/v2/shell";
import { Band, Container, Faq, NextLinks, PageHead, Sign } from "@/components/v2/kit";
import { THEMES } from "@/components/v2/faq-data";

export const metadata: Metadata = {
  title: "Questions fréquentes (V2)",
  description: "Prix, fonctionnement, données, que faire si vous avez déjà payé, offre des cabinets et des banques : les réponses courtes aux questions posées à Sentinelle.",
};

/**
 * QUESTIONS FRÉQUENTES (V2). Même contenu que /questions.
 * Choix : l'urgence d'abord. Une personne qui vient de payer un escroc ne doit pas chercher sa réponse sous les tarifs.
 */
export default function V2Questions() {
  const ordered = [...THEMES].sort((a, b) => (a.id === "victime" ? -1 : b.id === "victime" ? 1 : 0));
  return (
    <Shell>
      <PageHead
        title="Questions fréquentes"
        lead="Les questions des dirigeants, des comptables et de nos partenaires. Des réponses courtes, sur ce que Sentinelle fait vraiment."
        updated="7 décembre 2026"
      >
        <p className="mt-8 flex max-w-3xl flex-wrap items-center gap-3 rounded-xl border-2 border-(--v2-red) bg-(--v2-red-bg) p-4 text-lg">
          <Sign kind="stop" />
          <span><strong>Vous venez de payer sur un faux RIB&nbsp;?</strong> Appelez votre banque maintenant. <a href="#victime" className="v2-link">Les premiers gestes</a></span>
        </p>
        <nav aria-labelledby="themes" className="mt-8">
          <h2 id="themes" className="text-lg font-extrabold">Thèmes</h2>
          <ul className="mt-2 flex flex-wrap gap-2">
            {ordered.map((t) => (
              <li key={t.id}>
                <a href={`#${t.id}`} className="inline-flex min-h-12 items-center rounded-full border-2 border-(--v2-ink) bg-white px-4 text-base font-bold hover:bg-(--v2-sand)">{t.title}</a>
              </li>
            ))}
          </ul>
        </nav>
      </PageHead>

      {ordered.map((t, i) => (
        <Band key={t.id} id={t.id} labelledBy={`${t.id}-t`} tone={i % 2 ? "paper" : "white"}>
          <Container narrow>
            <h2 id={`${t.id}-t`} className="flex items-center gap-3 text-[1.8rem] font-extrabold leading-tight sm:text-[2.2rem]">
              {t.id === "victime" && <Sign kind="stop" className="h-9 w-9" />}
              {t.title}
            </h2>
            <p className="mt-3 text-lg text-(--v2-ink-2)">{t.lead}</p>
            <div className="mt-6">
              <Faq
                items={t.items.map((it) => ({
                  q: it.q,
                  a: (
                    <>
                      <p>{it.text}</p>
                      {it.links && (
                        <p className="mt-3 flex flex-wrap gap-x-6 gap-y-1">
                          {it.links.map((l) => <Link key={l.href} href={l.href} className="v2-link">{l.label}</Link>)}
                        </p>
                      )}
                    </>
                  ),
                }))}
              />
            </div>
          </Container>
        </Band>
      ))}

      <NextLinks
        items={[
          { href: "/v2/comment-ca-marche", title: "Comment ça marche", text: "De l'inscription à l'alerte, chaque étape expliquée." },
          { href: "/v2/securite", title: "Sécurité et données", text: "Comment vos données sont protégées, et qui peut y accéder." },
          { href: "/guide", title: "Que faire si… ?", text: "Les bons réflexes face à chaque arnaque, en quelques minutes." },
        ]}
      />
    </Shell>
  );
}
