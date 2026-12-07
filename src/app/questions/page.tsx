import type { Metadata } from "next";
import { SceneQuestions } from "@/components/illustrations/scenes";
import Link from "next/link";
import { SiteShell } from "@/components/site/site-shell";
import { Faq, InPageToc, NextSteps, Section, SectionTitle, FaqStructuredData } from "@/components/site/kit";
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
 * Retiré faute de preuve : engagement et durée de contrat, délai de traitement d'une contestation,
 * connexion directe à une messagerie (pas encore de connecteur).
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
        text: "Rien. La page de votre entreprise, sa vérification et la protection sont gratuites pour les TPE et PME. Ce sont les banques, les experts-comptables et les assureurs qui financent : une fraude évitée chez leurs clients leur évite aussi un sinistre ou un litige.",
        links: [{ href: "/site#tarifs", label: "Voir les tarifs" }],
      },
      {
        q: "Comment mon entreprise est-elle inscrite ?",
        text: "Par votre banque, votre expert-comptable ou votre assureur, s'il est partenaire de Sentinelle. Il vous connaît déjà : il atteste que votre entreprise est sa cliente et qu'il a vérifié son dirigeant (une banque peut aussi attester votre IBAN). Vous recevez un lien par mail, un code à 6 chiffres confirme que c'est vous, et votre espace démarre certifié. Aucune pièce à envoyer.",
        links: [{ href: "/comment-ca-marche#inscription", label: "L'inscription, étape par étape" }],
      },
      {
        q: "Et si ma banque n'est pas partenaire ?",
        text: "Dites-nous qui est votre banque, votre cabinet ou votre assureur : nous le contactons pour qu'il puisse vous inscrire, et nous vous prévenons. Votre entreprise ne paie jamais.",
        links: [{ href: "/signup", label: "Mon entreprise veut être protégée" }],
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
        text: "Sentinelle ne lit que ce qu'on lui transmet pour analyse : l'expéditeur, l'objet et le texte d'un mail. Il ne peut ni envoyer, ni supprimer, ni déplacer un mail. Il ne se branche pas encore directement sur votre messagerie : aujourd'hui, vous collez une adresse ou un IBAN à vérifier, ou votre logiciel connecté les transmet.",
        links: [{ href: "/connecteurs", label: "Connecteurs et API" }],
      },
      {
        q: "Où sont stockées mes données ?",
        text: "La base de données est chez Supabase, dans l'Union européenne (Francfort). Le site est servi par Vercel, une société américaine. Sentinelle est conçu en France.",
        links: [{ href: "/securite", label: "Sécurité et données" }],
      },
      {
        q: "Mon expert-comptable ou ma banque voit-il mes mails ?",
        text: "Non. Un partenaire que vous avez accepté ne voit que des indicateurs : votre niveau de vérification, votre score de résilience (une note de protection sur 100), le nombre d'alertes et leur gravité. Jamais vos mails, vos IBAN ni vos montants. Vous pouvez lui retirer l'accès à tout moment.",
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
        text: "Candidatez comme partenaire. L'équipe Sentinelle vérifie à la main votre inscription au tableau de l'Ordre, puis vous inscrivez vos clients par leur SIREN en attestant ce que vous avez vérifié. Chaque client reçoit un lien, voit ce que vous verrez et ne verrez jamais, et active son espace.",
        links: [{ href: "/signup/partenaire", label: "Équiper mes clients" }],
      },
      {
        q: "Que peut attester une banque ?",
        text: "À l'ouverture d'un compte pro, la banque inscrit son client et atteste que l'entreprise est sa cliente, l'identité de son dirigeant et l'IBAN du compte. Il ne reste au client qu'à prouver son nom de domaine pour atteindre le niveau de vérification le plus haut.",
        links: [{ href: "/partenaires-reseau#banques", label: "L'offre pour les banques" }],
      },
      {
        q: "Peut-on brancher Sentinelle sur nos outils ?",
        text: "Oui, par l'API publique : vérifier un IBAN ou un mail avant de l'enregistrer, ou transmettre les nouveaux IBAN et factures à analyser. Chaque clé a ses droits et sa limite de requêtes, et sa création se confirme sur le téléphone.",
        links: [{ href: "/connecteurs", label: "Connecteurs et API" }],
      },
    ],
  },
];

const linkClass = "font-medium text-brand-800 underline underline-offset-4 hover:text-brand-900";


export default function QuestionsPage() {
  const total = THEMES.reduce((n, t) => n + t.items.length, 0);
  return (
    <SiteShell>
      {/* En-tête clair, recherche en premier : cette page sert à trouver une réponse vite (et varie le modèle des autres pages) */}
      <section aria-labelledby="questions-titre" className="border-b border-brand-100 bg-brand-50">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-6 py-12 sm:py-14 lg:grid-cols-[1.25fr_1fr]">
          <div>
            <h1 id="questions-titre" className="text-balance text-4xl font-semibold leading-[1.08] tracking-tight text-brand-900 sm:text-5xl">Questions fréquentes</h1>
            <p className="mt-5 max-w-2xl text-pretty text-lg leading-relaxed text-slate-700">
              Les questions des dirigeants, des comptables et de nos partenaires. Des réponses courtes, sur ce que Sentinelle fait vraiment.
            </p>
            <p className="mt-4 text-sm text-slate-600">Mis à jour le {UPDATED}</p>
            <div className="mt-8 max-w-xl">
              <FaqSearch targetId="liste-questions" />
            </div>
          </div>
          <div className="hidden w-full max-w-sm justify-self-center sm:block lg:justify-self-end">
            <SceneQuestions className="h-auto w-full" />
          </div>
        </div>
      </section>

      <Section tone="white">
        <div className="grid gap-10 lg:grid-cols-[14rem_1fr] lg:gap-14">
          <div>
            <InPageToc label="Thèmes" items={THEMES.map((t) => ({ href: `#${t.id}`, label: t.title }))} />
          </div>

          <div className="min-w-0">
            <p className="sr-only">{total} questions, réparties en {THEMES.length} thèmes.</p>
            {/* Une seule déclaration FAQPage pour toute la page (et non une par thème) */}
            <FaqStructuredData items={THEMES.flatMap((t) => t.items.map((it) => ({ q: it.q, text: it.text })))} />
            <div id="liste-questions" className="space-y-14">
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
