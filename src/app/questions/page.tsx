import type { Metadata } from "next";
import { SceneQuestions } from "@/components/illustrations/scenes";
import Link from "next/link";
import { SiteShell, PageHero } from "@/components/site/site-shell";
import { Faq, InPageToc, InShort, NextSteps, Section, SectionTitle, FaqStructuredData } from "@/components/site/kit";
import { FaqSearch } from "./faq-search";

export const metadata: Metadata = {
  title: "Questions fréquentes",
  description:
    "Prix, fonctionnement, données, que faire si vous avez déjà payé, offre des cabinets et des banques : les réponses courtes aux questions posées à Sentinelle.",
};

const UPDATED = "7 décembre 2026";

/**
 * QUESTIONS FRÉQUENTES. Chaque réponse est vérifiable dans le code ou la documentation :
 * gratuité (src/app/site/page.tsx, décision d'équipe), alerte sans blocage et score déterministe (src/ai/scoring.ts),
 * confirmation par le partenaire (src/app/confirmer), agrégats partenaires (src/core/partners/portfolio.ts),
 * base de menaces sans liste ni identité du signaleur, contestation (src/app/(app)/protection/actions.ts),
 * hébergement (mentions légales), parcours d'urgence et dossier de preuves (src/app/(app)/urgence, alerts/[id]/preuves),
 * habilitation des partenaires (src/app/(app)/portefeuille/actions.ts), attestation bancaire (CLAUDE.md), API (src/app/api/v1).
 * Retiré faute de preuve : engagement et durée de contrat, délai de traitement d'une contestation, surveillance
 * réelle des domaines sosies (simulée en démo), connexion directe à une messagerie (pas encore de connecteur).
 */
type Link_ = { href: string; label: string };
type Q = { q: string; text: string; links?: Link_[] };
type Theme = { id: string; title: string; lead: string; items: Q[] };

const THEMES: Theme[] = [
  {
    id: "prix",
    title: "Prix et installation",
    lead: "Ce que ça coûte à votre entreprise, et ce qu'il faut installer.",
    items: [
      {
        q: "Combien coûte Sentinelle pour mon entreprise ?",
        text: "Rien. La page de votre entreprise, sa vérification et la protection sont gratuites pour les TPE et PME. Ce sont les banques, les experts-comptables et les assureurs qui équipent leurs clients : une fraude évitée chez vous leur évite aussi un sinistre ou un litige.",
        links: [{ href: "/site#tarifs", label: "Voir les tarifs" }],
      },
      {
        q: "Faut-il installer un logiciel ?",
        text: "Non. Sentinelle s'ouvre dans votre navigateur. Sur téléphone, vous pouvez l'ajouter à l'écran d'accueil comme une application.",
      },
    ],
  },
  {
    id: "service",
    title: "Ce que fait Sentinelle",
    lead: "Ce qu'il regarde, ce qu'il vous dit, et ce qu'il ne fait jamais.",
    items: [
      {
        q: "Sentinelle peut-il bloquer mes paiements ?",
        text: "Non. Sentinelle alerte, il ne bloque jamais. Il explique pourquoi une situation est suspecte et ce qu'il faut faire. C'est toujours vous qui décidez.",
      },
      {
        q: "Que vérifie Sentinelle avant un virement ?",
        text: "La situation entière : l'adresse de l'expéditeur et l'âge de son domaine, l'IBAN comparé à celui que le fournisseur a certifié, vos habitudes de paiement, les annonces légales du fournisseur et les signalements du réseau. Le verdict vient de règles fixes. L'assistant l'explique, mais il ne peut pas le changer.",
        links: [{ href: "/comment-ca-marche", label: "Comment ça marche" }],
      },
      {
        q: "Comment savoir si la demande vient vraiment de mon fournisseur ?",
        text: "Depuis l'alerte, demandez-lui confirmation en un clic. S'il répond « C'est bien nous », l'alerte se ferme. S'il répond « Ce n'est pas nous », la fraude est confirmée, signalée au réseau, et il est prévenu qu'on se fait passer pour lui.",
      },
      {
        q: "Mon fournisseur n'utilise pas Sentinelle. Ça marche quand même ?",
        text: "Oui. Sentinelle s'appuie aussi sur les registres publics, la base de menaces et vos habitudes de paiement. Votre fournisseur peut confirmer une demande depuis un simple lien reçu par mail, sans créer de compte. Vous pouvez aussi l'inviter depuis sa fiche.",
      },
      {
        q: "Et si quelqu'un se fait passer pour mon entreprise ?",
        text: "Quand un client répond « Ce n'est pas nous » à une demande faite en votre nom, vous recevez une alerte d'usurpation. Le badge « Entreprise vérifiée » de votre site s'affiche en rouge s'il est copié sur un autre site.",
        links: [{ href: "/guide/entreprise-usurpee", label: "Guide : mon entreprise est usurpée" }],
      },
    ],
  },
  {
    id: "donnees",
    title: "Vos données",
    lead: "Ce que Sentinelle lit, où c'est stocké, et qui le voit.",
    items: [
      {
        q: "Lisez-vous mes mails ?",
        text: "Sentinelle ne lit que les mails qu'on lui transmet pour analyse : expéditeur, objet, texte et en-têtes d'authentification. Il ne peut ni envoyer, ni supprimer, ni déplacer un mail. Il n'existe pas encore de connecteur direct avec une messagerie : les mails arrivent par l'API.",
        links: [{ href: "/connecteurs", label: "Connecteurs et API" }],
      },
      {
        q: "Où sont stockées mes données ?",
        text: "La base de données est chez Supabase, dans l'Union européenne (Francfort). Le site est servi par Vercel, une société américaine. Sentinelle est conçu en France.",
        links: [{ href: "/securite", label: "Sécurité et données" }],
      },
      {
        q: "Mon expert-comptable ou ma banque voit-il mes mails ?",
        text: "Non. Un partenaire que vous avez accepté ne voit que des indicateurs : votre niveau de vérification, votre score de résilience, le nombre d'alertes et leur gravité. Jamais vos mails, vos IBAN ni vos montants. Vous pouvez lui retirer l'accès à tout moment.",
      },
      {
        q: "Qui voit les signalements de fraude ?",
        text: "Personne ne peut consulter une liste. On peut seulement demander si une valeur précise est connue : un IBAN, une adresse mail, un domaine, un numéro ou un lien. L'entreprise qui a signalé n'est jamais révélée.",
      },
      {
        q: "Mon entreprise est signalée à tort. Que faire ?",
        text: "Contestez le signalement depuis votre espace, rubrique Protection. Il est marqué « contesté » pendant l'examen, et retiré s'il n'est pas fondé.",
      },
      {
        q: "Revendez-vous mes données ?",
        text: "Non. Pas de publicité, pas de revente, pas de traceur publicitaire. Le site n'utilise que les cookies nécessaires à son fonctionnement.",
        links: [{ href: "/confidentialite", label: "Politique de confidentialité" }],
      },
    ],
  },
  {
    id: "victime",
    title: "Si vous êtes déjà victime",
    lead: "Les premiers gestes, dans l'ordre. Chaque heure compte.",
    items: [
      {
        q: "J'ai payé sur un faux RIB. Que faire tout de suite ?",
        text: "Appelez votre banque maintenant et demandez le « rappel des fonds » du virement. Portez plainte ensuite, signalez l'arnaque sur Cybermalveillance.gouv.fr, et prévenez votre assureur : un contrat peut couvrir la perte.",
        links: [{ href: "/guide/deja-paye", label: "Guide : j'ai déjà payé" }],
      },
      {
        q: "Sentinelle peut-il récupérer mon argent ?",
        text: "Non : seule votre banque peut tenter le rappel des fonds. Sentinelle vous aide à agir vite, avec un parcours d'urgence étape par étape et un dossier de preuves de l'alerte (PDF, CSV ou JSON) à remettre à la banque, à la police ou à l'assureur.",
      },
      {
        q: "J'ai cliqué sur un lien douteux. Que faire ?",
        text: "Changez tout de suite le mot de passe concerné, depuis le vrai site, et activez la double authentification. Si vous avez ouvert une pièce jointe, débranchez l'ordinateur du réseau et faites-le vérifier. Prévenez votre équipe : le dire vite protège tout le monde.",
        links: [{ href: "/guide/j-ai-clique", label: "Guide : j'ai cliqué" }],
      },
    ],
  },
  {
    id: "partenaires",
    title: "Pour les partenaires",
    lead: "Experts-comptables, banques et assureurs qui équipent leurs clients.",
    items: [
      {
        q: "Je suis expert-comptable. Comment équiper mes clients ?",
        text: "Inscrivez votre cabinet comme partenaire. Votre habilitation est vérifiée, puis vous équipez vos clients par leur SIREN. Chaque client voit ce que vous verrez et ne verrez jamais, puis accepte ou refuse.",
        links: [{ href: "/signup?partenaire=1", label: "Inscrire mon cabinet" }],
      },
      {
        q: "Que peut attester une banque ?",
        text: "À l'ouverture d'un compte pro, la banque atteste l'identité de son client, son dirigeant et son IBAN, seulement si le SIREN correspond. Il ne reste au client qu'à prouver son nom de domaine pour atteindre le niveau de vérification le plus haut.",
        links: [{ href: "/partenaires-reseau#banques", label: "L'offre pour les banques" }],
      },
      {
        q: "Peut-on brancher Sentinelle sur nos outils ?",
        text: "Oui, par l'API publique : vérifier un IBAN ou un mail avant de l'enregistrer, ou envoyer des événements à analyser. Chaque clé a ses droits et sa limite de requêtes, et sa création se confirme sur le téléphone.",
        links: [{ href: "/connecteurs", label: "Connecteurs et API" }],
      },
    ],
  },
];

const linkClass = "font-medium text-brand-800 underline underline-offset-4 hover:text-brand-900";

const hex = (cx: number, cy: number, r: number) =>
  [[0, -r], [0.866 * r, -r / 2], [0.866 * r, r / 2], [0, r], [-0.866 * r, r / 2], [-0.866 * r, -r / 2]].map(([x, y]) => `${cx + x},${cy + y}`).join(" ");


export default function QuestionsPage() {
  const total = THEMES.reduce((n, t) => n + t.items.length, 0);
  return (
    <SiteShell>
      <PageHero
        title="Questions fréquentes"
        lead="Les questions que posent les dirigeants, les comptables et nos partenaires. Des réponses courtes, et seulement ce que Sentinelle fait vraiment."
        updated={UPDATED}
        art={<SceneQuestions className="h-auto w-full max-w-md lg:w-[30rem] lg:max-w-none" />}
      />

      <Section tone="white" className="[&>div]:pb-0">
        <InShort
          items={[
            <>Votre entreprise ne paie rien : sa banque, son expert-comptable ou son assureur l&apos;équipe.</>,
            <>Sentinelle alerte, il ne bloque jamais un paiement. Vous décidez.</>,
            <>Déjà payé un escroc ? <Link href="/guide/deja-paye" className={linkClass}>Appelez votre banque maintenant</Link> et demandez le rappel des fonds.</>,
          ]}
        />
      </Section>

      <Section tone="white">
        <div className="grid gap-10 lg:grid-cols-[14rem_1fr] lg:gap-14">
          <div>
            <InPageToc label="Thèmes" items={THEMES.map((t) => ({ href: `#${t.id}`, label: t.title }))} />
          </div>

          <div className="min-w-0">
            <FaqSearch targetId="liste-questions" />
            <p className="sr-only">{total} questions, réparties en {THEMES.length} thèmes.</p>
            {/* Une seule déclaration FAQPage pour toute la page (et non une par thème) */}
            <FaqStructuredData items={THEMES.flatMap((t) => t.items.map((it) => ({ q: it.q, text: it.text })))} />
            <div id="liste-questions" className="mt-10 space-y-14">
              {THEMES.map((t) => (
                <div key={t.id} data-faq-theme>
                  <SectionTitle id={t.id} title={t.title} lead={t.lead} />
                  <div className="mt-6">
                    <Faq
                      id={`faq-${t.id}`}
                      structuredData={false}
                      items={t.items.map((it) => ({
                        q: it.q,
                        text: it.text,
                        a: (
                          <>
                            <p className="max-w-[68ch]">{it.text}</p>
                            {it.links && (
                              <p className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
                                {it.links.map((l) => (
                                  <Link key={l.href} href={l.href} className={`${linkClass} inline-flex min-h-11 items-center`}>{l.label}</Link>
                                ))}
                              </p>
                            )}
                          </>
                        ),
                      }))}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Section>

      <Section tone="night" labelledBy="pas-trouve">
        <SectionTitle
          id="pas-trouve"
          dark
          title="Vous ne trouvez pas votre réponse ?"
          lead="Les guides « Que faire si… ? » décrivent chaque arnaque, les signes qui doivent alerter et les bons gestes, sans compte ni inscription."
        />
        <p className="mt-8">
          <Link href="/guide" className="inline-flex min-h-12 items-center rounded-full bg-white px-6 font-semibold text-brand-900 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
            Ouvrir les guides
          </Link>
        </p>
      </Section>

      <NextSteps
        items={[
          { href: "/comment-ca-marche", title: "Comment ça marche", text: "Ce que Sentinelle regarde avant chaque paiement, étape par étape." },
          { href: "/securite", title: "Sécurité et données", text: "Comment vos comptes et vos données sont protégés." },
          { href: "/partenaires-reseau", title: "Partenaires", text: "Banques, cabinets et assureurs : équiper vos clients." },
        ]}
      />
    </SiteShell>
  );
}
