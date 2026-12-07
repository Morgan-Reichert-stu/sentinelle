import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { ExternalLink } from "@/app/conditions/legal-ui";
import { SceneMentionsLegales } from "@/components/illustrations/scenes";
import { SiteShell, PageHero } from "@/components/site/site-shell";
import { InPageToc, NextSteps } from "@/components/site/kit";

export const metadata: Metadata = {
  title: "Mentions légales",
  description: "Éditeur, hébergement et prestataires techniques du service Sentinelle.",
  robots: { index: true, follow: true },
};

/** Information manquante que l'équipe doit renseigner avant la mise en ligne réelle. */
function ToComplete({ children }: { children: ReactNode }) {
  return (
    <mark className="rounded bg-amber-100 px-1 py-0.5 font-medium text-amber-900 ring-1 ring-amber-300">
      [à compléter : {children}]
    </mark>
  );
}

function LegalSection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="mt-12 scroll-mt-28 first:mt-0">
      <h2 id={id} className="text-balance text-2xl font-semibold tracking-tight text-slate-900">{title}</h2>
      <div className="mt-3 space-y-3">{children}</div>
    </section>
  );
}

const linkClass = "font-medium text-brand-800 underline underline-offset-2 hover:text-brand-900";

const TOC = [
  { href: "#editeur", label: "Éditeur du site" },
  { href: "#hebergement", label: "Hébergement" },
  { href: "#prestataires", label: "Prestataires techniques" },
  { href: "#sources", label: "Sources publiques" },
  { href: "#demo", label: "Instance de démonstration" },
  { href: "#donnees", label: "Données et conditions" },
  { href: "#accessibilite", label: "Accessibilité" },
];

export default function MentionsLegalesPage() {
  return (
    <SiteShell>
      <PageHero
        title="Mentions légales"
        lead="Qui édite Sentinelle, qui l'héberge, et quels prestataires et sources publiques il utilise."
        updated="7 décembre 2026"
        art={<SceneMentionsLegales className="h-auto w-full max-w-md lg:w-[30rem] lg:max-w-none" />}
      />

      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-14 sm:py-16 lg:grid-cols-[14rem_1fr] lg:gap-14">
        <div>
          <InPageToc items={TOC} />
        </div>

        <article className="min-w-0 max-w-prose text-base leading-relaxed text-slate-700">
          <p className="mb-12 text-lg">
            Ces informations sont publiées en application de l&apos;article 1-1 de la loi n° 2004-575 du 21 juin 2004
            pour la confiance dans l&apos;économie numérique (LCEN), dans sa rédaction issue de la loi n° 2024-449 du
            21 mai 2024 (loi SREN). Les champs signalés en orange restent à renseigner par l&apos;équipe avant
            l&apos;ouverture à de vrais clients.
          </p>

          <LegalSection id="editeur" title="Éditeur du site">
            <p>
              Sentinelle est un projet étudiant présenté à la Vibe Coding Arena II, porté par l&apos;équipe BRUTECH.
              Entité juridique qui édite le service :{" "}
              <ToComplete>société, association ou personne physique</ToComplete>.
            </p>
            <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[max-content_1fr]">
              <dt className="font-medium text-slate-900">Dénomination</dt>
              <dd><ToComplete>dénomination ou nom de la personne physique éditrice</ToComplete></dd>
              <dt className="font-medium text-slate-900">Forme juridique et capital</dt>
              <dd><ToComplete>forme juridique et montant du capital</ToComplete></dd>
              <dt className="font-medium text-slate-900">Adresse du siège</dt>
              <dd><ToComplete>adresse du siège</ToComplete></dd>
              <dt className="font-medium text-slate-900">Immatriculation</dt>
              <dd><ToComplete>numéro SIREN et RCS</ToComplete></dd>
              <dt className="font-medium text-slate-900">Téléphone</dt>
              <dd><ToComplete>numéro de téléphone</ToComplete></dd>
              <dt className="font-medium text-slate-900">Contact</dt>
              <dd><ToComplete>adresse e-mail de contact</ToComplete></dd>
              <dt className="font-medium text-slate-900">Directeur de la publication</dt>
              <dd><ToComplete>nom d&apos;une personne physique</ToComplete></dd>
            </dl>
          </LegalSection>

          <LegalSection id="hebergement" title="Hébergement">
            <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[max-content_1fr]">
              <dt className="font-medium text-slate-900">Site et code serveur</dt>
              <dd>
                Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis
                (<ExternalLink href="https://vercel.com">vercel.com</ExternalLink>).
                Téléphone : <ToComplete>téléphone de l&apos;hébergeur, à relever sur ses mentions officielles</ToComplete>
              </dd>
              <dt className="font-medium text-slate-900">Base de données et authentification</dt>
              <dd>
                Supabase Inc., États-Unis (<ExternalLink href="https://supabase.com">supabase.com</ExternalLink>).
                Adresse et téléphone : <ToComplete>coordonnées de Supabase Inc., à relever sur ses mentions officielles</ToComplete>.
                Région des serveurs annoncée : Union européenne (Francfort) <ToComplete>région à confirmer pour chaque projet</ToComplete>.
              </dd>
            </dl>
          </LegalSection>

          <LegalSection id="prestataires" title="Prestataires techniques">
            <ul className="list-disc space-y-2 pl-5">
              <li>
                Mails transactionnels (codes de connexion, alertes de sécurité, confirmations) : Brevo, Paris, France
                (<ExternalLink href="https://www.brevo.com/fr/">brevo.com</ExternalLink>).
                Raison sociale : <ToComplete>raison sociale actuelle de Brevo</ToComplete>.
              </li>
              <li>
                Contrôle anti-robot, quand il est activé : Cloudflare Turnstile, Cloudflare Inc., États-Unis.
              </li>
              <li>Aucun modèle d&apos;intelligence artificielle externe n&apos;est appelé aujourd&apos;hui sur le service en ligne.</li>
            </ul>
          </LegalSection>

          <LegalSection id="sources" title="Sources de données publiques">
            <p>Pour vérifier les entreprises, Sentinelle interroge les sources publiques suivantes :</p>
            <ul className="list-disc space-y-1 pl-5">
              <li>API « Recherche d&apos;entreprises » (DINUM) ;</li>
              <li>base Sirene de l&apos;INSEE ;</li>
              <li>Registre national des entreprises (RNE) ;</li>
              <li>BODACC, annonces légales (DILA) ;</li>
              <li>VIES, numéros de TVA intracommunautaire (Commission européenne) ;</li>
              <li>Base Adresse Nationale (IGN) ;</li>
              <li>RDAP, pour l&apos;âge des noms de domaine.</li>
            </ul>
            <p>
              La liste des dirigeants du registre n&apos;est pas conservée : la comparaison se fait en direct et seul son
              résultat est gardé, avec, pour le dirigeant qui s&apos;inscrit lui-même, son nom et sa qualité.
            </p>
          </LegalSection>

          <LegalSection id="demo" title="Instance de démonstration">
            <p>
              L&apos;instance de démonstration contient uniquement des entreprises et des données fictives. Certaines
              vérifications y sont simulées. N&apos;y saisissez pas de vraies informations personnelles ou bancaires.
            </p>
          </LegalSection>

          <LegalSection id="donnees" title="Données personnelles, cookies et conditions">
            <p>
              Le traitement des données personnelles et l&apos;usage des cookies sont décrits dans
              la <Link href="/confidentialite" className={linkClass}>politique de confidentialité</Link>. Les règles
              d&apos;utilisation du service sont dans les <Link href="/conditions" className={linkClass}>conditions d&apos;utilisation</Link>.
            </p>
            <p>
              Vous pensez être signalé à tort dans la base de menaces ? <Link href="/confidentialite/contestation" className={linkClass}>Contestez sans compte</Link>.
            </p>
          </LegalSection>

          <LegalSection id="accessibilite" title="Accessibilité">
            <p>
              L&apos;état de conformité du site et les moyens de nous signaler un problème sont décrits dans
              la <Link href="/accessibilite" className={linkClass}>déclaration d&apos;accessibilité</Link>.
            </p>
          </LegalSection>
        </article>
      </div>

      <NextSteps
        items={[
          { href: "/confidentialite", title: "Confidentialité", text: "Les données traitées, combien de temps, les cookies et vos droits." },
          { href: "/conditions", title: "Conditions d'utilisation", text: "Ce que fait le service, ce qu'il ne fait pas, les règles de signalement." },
          { href: "/securite", title: "Sécurité et données", text: "Comment vos comptes et vos données sont protégés." },
        ]}
      />
    </SiteShell>
  );
}
