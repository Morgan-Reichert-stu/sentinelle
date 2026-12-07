import type { Metadata } from "next";
import { SceneAccessibilite } from "@/components/illustrations/scenes";
import type { ReactNode } from "react";
import Link from "next/link";
import { SiteShell, PageHero } from "@/components/site/site-shell";
import { Callout, HexList, InPageToc, InShort, NextSteps, Section, SectionTitle } from "@/components/site/kit";

export const metadata: Metadata = {
  title: "Accessibilité",
  description:
    "Déclaration d'accessibilité du site Sentinelle : état de conformité au RGAA 4.1 et aux WCAG 2.1 niveau AA, ce qui est fait, les limites connues, comment nous signaler un problème.",
};

const UPDATED = "7 décembre 2026";

/** Information que l'équipe doit renseigner (même style que les mentions légales). */
function ToComplete({ children }: { children: ReactNode }) {
  return (
    <mark className="rounded bg-amber-100 px-1 py-0.5 font-medium text-amber-900 ring-1 ring-amber-300">
      [à compléter : {children}]
    </mark>
  );
}

function External({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="font-medium text-brand-800 underline underline-offset-4 hover:text-brand-900">
      {children}
      <span className="sr-only"> (s&apos;ouvre dans un nouvel onglet)</span>
    </a>
  );
}


// Chaque phrase correspond à une mesure faite (script Playwright, Chrome) : ne rien ajouter qui n'ait été vérifié.
const DONE = [
  <>Un lien « Aller au contenu » au début de chaque page du site, de l&apos;inscription et de la connexion, pour passer directement au texte.</>,
  <>Les actions se font au clavier, avec un contour de focus visible sur les liens, boutons et champs, y compris sur les bandeaux bleu nuit.</>,
  <>Les animations s&apos;arrêtent si votre appareil demande de réduire les animations.</>,
  <>Des couleurs de texte mesurées à un contraste d&apos;au moins 4,5:1. L&apos;orange de la marque ne sert jamais pour du texte sur fond blanc.</>,
  <>Des titres qui s&apos;emboîtent dans l&apos;ordre (titre 1, puis 2, puis 3) et des zones de page repérables (en-tête, contenu principal, pied de page).</>,
  <>Des champs de formulaire étiquetés. À l&apos;inscription, à la connexion et pour la lettre d&apos;information, l&apos;erreur est écrite sous le champ concerné, reliée à lui, et le curseur y revient.</>,
  <>Des schémas accompagnés d&apos;un texte qui dit la même chose ; les illustrations décoratives sont masquées aux lecteurs d&apos;écran.</>,
  <>Des statuts toujours écrits en toutes lettres (« Disponible », « En construction »), jamais portés par la couleur seule.</>,
  <>Des liens externes qui annoncent qu&apos;ils s&apos;ouvrent dans un nouvel onglet.</>,
  <>Des zones cliquables d&apos;au moins 24 pixels de côté, ou assez espacées (WCAG 2.2, critère 2.5.8).</>,
  <>Une page lisible sans défilement horizontal sur un écran de 320 pixels et avec un zoom à 400 %, bandeau d&apos;information sur les cookies compris.</>,
];

const LIMITS = [
  <>
    <strong className="font-semibold text-slate-900">Aucun audit externe.</strong> Nos contrôles sont internes et automatisés : navigation
    au clavier, structure des titres, contrastes calculés, zoom à 200 et 400 %, affichage sur ordinateur et sur téléphone, avec le navigateur
    Chrome. Ils ne remplacent pas un audit complet des 106 critères du RGAA.
  </>,
  <>
    <strong className="font-semibold text-slate-900">Pas encore testé avec un lecteur d&apos;écran.</strong> La restitution vocale (NVDA,
    VoiceOver, TalkBack) n&apos;a pas encore été vérifiée : schémas décrits, listes de suggestions, messages d&apos;erreur.
  </>,
  <>
    <strong className="font-semibold text-slate-900">Ce qui reste à corriger sur le site public.</strong> Sur l&apos;accueil, le contour de
    focus du champ « Vérifier » est trop pâle et le texte d&apos;introduction passe sur une photo dont le contraste reste à confirmer. Les champs
    de recherche du guide et des questions ont une bordure trop pâle. À l&apos;inscription, le curseur se place d&apos;emblée dans le premier champ (le lien « Aller au contenu » est alors
    sauté). Lors d&apos;une première visite, une fenêtre d&apos;accueil peut s&apos;ouvrir seule et prendre le focus : la touche Échap la
    ferme. Certaines zones cliquables font moins de 44 pixels sur téléphone.
  </>,
  <>
    <strong className="font-semibold text-slate-900">L&apos;espace connecté.</strong> La console (alertes, partenaires, réglages) suit les mêmes
    règles, mais elle n&apos;a pas encore été vérifiée écran par écran.
  </>,
  <>
    <strong className="font-semibold text-slate-900">Le dossier de preuves en PDF.</strong> Il est produit par la fonction d&apos;impression du
    navigateur. Sa lecture avec un lecteur d&apos;écran n&apos;a pas été vérifiée ; les versions CSV et JSON contiennent les mêmes informations.
  </>,
  <>
    <strong className="font-semibold text-slate-900">La démonstration.</strong> Le bureau simulé imite des outils de bureau pour la
    démonstration. Il n&apos;est pas conçu pour les technologies d&apos;assistance et n&apos;existe pas dans le service réel.
  </>,
  <>
    <strong className="font-semibold text-slate-900">Le contrôle anti-robot.</strong> Quand il est activé (Cloudflare Turnstile), il est en
    général invisible. S&apos;il vous bloque, écrivez-nous : nous traiterons votre demande autrement.
  </>,
];

const TECH = ["HTML", "CSS", "JavaScript (React, Next.js)", "WAI-ARIA", "SVG"];

export default function AccessibilitePage() {
  return (
    <SiteShell>
      <PageHero
        title="Déclaration d'accessibilité"
        lead="Sentinelle doit pouvoir servir à tout le monde, au clavier, avec un lecteur d'écran ou un agrandissement. Voici où nous en sommes, sans arrondir."
        updated={UPDATED}
        art={<SceneAccessibilite className="h-auto w-full max-w-md lg:w-[30rem] lg:max-w-none" />}
      />

      <Section tone="white" className="[&>div]:pb-0">
        <InShort
          items={[
            <>Ce site est <strong className="font-semibold text-slate-900">partiellement conforme</strong> au RGAA 4.1 (WCAG 2.1, niveau AA).</>,
            <>Aucun audit externe n&apos;a encore été réalisé : nos vérifications sont internes.</>,
            <>Un obstacle ? Écrivez-nous. Sans réponse, vous pouvez saisir le Défenseur des droits.</>,
          ]}
        />
      </Section>

      <Section tone="white">
        <div className="grid gap-10 lg:grid-cols-[14rem_1fr] lg:gap-14">
          <div>
            <InPageToc
              items={[
                { href: "#etat", label: "État de conformité" },
                { href: "#fait", label: "Ce qui est fait" },
                { href: "#limites", label: "Limites connues" },
                { href: "#technologies", label: "Technologies utilisées" },
                { href: "#contact", label: "Nous signaler un problème" },
                { href: "#recours", label: "Voies de recours" },
              ]}
            />
          </div>

          <div className="min-w-0 max-w-3xl space-y-16">
            <section aria-labelledby="etat" className="scroll-mt-28">
              <SectionTitle id="etat" title="État de conformité" />
              <div className="mt-5 space-y-4 text-lg leading-relaxed text-slate-700">
                <p>
                  Le groupe BRUTECH, qui porte le projet Sentinelle, s&apos;engage à rendre ce site accessible. Cette déclaration
                  s&apos;applique au site public de Sentinelle : accueil, pages d&apos;information, guides, inscription et connexion.
                </p>
                <p>
                  Référentiel visé : <abbr title="Référentiel général d'amélioration de l'accessibilité">RGAA</abbr> 4.1, qui
                  reprend les <abbr title="Web Content Accessibility Guidelines">WCAG</abbr> 2.1 au niveau AA.
                </p>
                <Callout title="Partiellement conforme">
                  Aucun audit externe n&apos;a été réalisé, donc aucun taux de conformité n&apos;est publié. Les non-conformités
                  que nous connaissons sont listées plus bas. Cette déclaration est faite volontairement.
                </Callout>
              </div>
            </section>

            <section aria-labelledby="fait" className="scroll-mt-28">
              <SectionTitle id="fait" title="Ce qui est fait" lead="Ce que nous avons mesuré sur les pages du site public." />
              <HexList className="mt-6" items={DONE} />
            </section>

            <section aria-labelledby="limites" className="scroll-mt-28">
              <SectionTitle id="limites" title="Limites connues" lead="Ce qui n'est pas encore vérifié ou pas encore accessible." />
              <HexList className="mt-6" items={LIMITS} />
            </section>

            <section aria-labelledby="technologies" className="scroll-mt-28">
              <SectionTitle id="technologies" title="Technologies utilisées" />
              <ul className="mt-5 flex flex-wrap gap-2">
                {TECH.map((t) => (
                  <li key={t} className="rounded-full border border-slate-300 px-3 py-1 text-sm font-medium text-slate-800">{t}</li>
                ))}
              </ul>
            </section>

            <section aria-labelledby="contact" className="scroll-mt-28">
              <SectionTitle id="contact" title="Nous signaler un problème" />
              <div className="mt-5 space-y-4 text-lg leading-relaxed text-slate-700">
                <p>
                  Un contenu ou un service vous est inaccessible ? Dites-nous lequel, sur quelle page et avec quel équipement.
                  Nous vous donnerons l&apos;information sous une autre forme et corrigerons la page.
                </p>
                <dl className="grid gap-x-6 gap-y-2 text-base sm:grid-cols-[max-content_1fr]">
                  <dt className="font-semibold text-slate-900">Adresse mail</dt>
                  <dd><ToComplete>adresse de contact</ToComplete></dd>
                  <dt className="font-semibold text-slate-900">Courrier</dt>
                  <dd><ToComplete>adresse postale</ToComplete></dd>
                </dl>
              </div>
            </section>

            <section aria-labelledby="recours" className="scroll-mt-28">
              <SectionTitle id="recours" title="Voies de recours" />
              <div className="mt-5 space-y-4 text-lg leading-relaxed text-slate-700">
                <p>
                  Vous nous avez signalé un défaut et notre réponse ne vous satisfait pas ? Vous pouvez saisir le Défenseur des
                  droits :
                </p>
                <HexList
                  items={[
                    <>par le <External href="https://formulaire.defenseurdesdroits.fr/">formulaire en ligne du Défenseur des droits</External> ;</>,
                    <>auprès d&apos;un délégué près de chez vous, listé sur <External href="https://www.defenseurdesdroits.fr/">defenseurdesdroits.fr</External> ;</>,
                    <>par courrier gratuit, sans timbre : Défenseur des droits, Libre réponse 71120, 75342 Paris CEDEX 07.</>,
                  ]}
                />
              </div>
            </section>
          </div>
        </div>
      </Section>

      <Section tone="sky" labelledBy="date-declaration">
        <h2 id="date-declaration" className="text-2xl font-semibold tracking-tight text-slate-900">Établissement de la déclaration</h2>
        <p className="mt-3 max-w-2xl leading-relaxed text-slate-700">
          Déclaration établie le 7 décembre 2026, à partir de vérifications internes. Elle sera mise à jour après chaque
          correction importante et après un audit externe. La{" "}
          <Link href="/mentions-legales" className="font-medium text-brand-800 underline underline-offset-4 hover:text-brand-900">page des mentions légales</Link>{" "}
          indique qui édite le site.
        </p>
      </Section>

      <NextSteps
        items={[
          { href: "/questions", title: "Questions fréquentes", text: "Les réponses courtes sur le prix, les données et les partenaires." },
          { href: "/confidentialite", title: "Confidentialité", text: "Les données traitées, combien de temps, et vos droits." },
          { href: "/guide", title: "Que faire si… ?", text: "Les guides pour réagir à chaque arnaque, sans compte." },
        ]}
      />
    </SiteShell>
  );
}
