import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { Scale } from "lucide-react";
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
  { href: "#donnees", label: "Données et cookies" },
  { href: "#accessibilite", label: "Accessibilité" },
];

/** Une seule alvéole au trait : le cadre légal du service. */
function LegalArt() {
  return (
    <div className="relative h-44 w-40">
      <svg viewBox="0 0 160 176" className="absolute inset-0 h-full w-full" fill="none">
        <polygon points="80,4 154,46 154,130 80,172 6,130 6,46" stroke="#ffffff" strokeWidth="1.5" strokeLinejoin="round" />
        <polygon points="80,22 138,55 138,121 80,154 22,121 22,55" stroke="#1a56cf" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
      <Scale aria-hidden className="absolute left-1/2 top-1/2 h-14 w-14 -translate-x-1/2 -translate-y-1/2 text-white" strokeWidth={1.25} />
    </div>
  );
}

export default function MentionsLegalesPage() {
  return (
    <SiteShell>
      <PageHero
        title="Mentions légales"
        lead="Qui édite Sentinelle, qui l'héberge, et quels prestataires et sources publiques il utilise."
        updated="7 décembre 2026"
        art={<LegalArt />}
      />

      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-14 sm:py-16 lg:grid-cols-[14rem_1fr] lg:gap-14">
        <div>
          <InPageToc items={TOC} />
        </div>

        <article className="min-w-0 max-w-prose text-base leading-relaxed text-slate-700">
          <p className="mb-12 text-lg">
            Ces informations sont publiées en application de l&apos;article 6-III de la loi n° 2004-575 du 21 juin 2004
            pour la confiance dans l&apos;économie numérique (LCEN).
          </p>

          <LegalSection id="editeur" title="Éditeur du site">
            <p>
              Sentinelle est un projet étudiant porté par le groupe BRUTECH et présenté à la Vibe Coding Arena II.
            </p>
            <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[max-content_1fr]">
              <dt className="font-medium text-slate-900">Forme juridique</dt>
              <dd><ToComplete>forme juridique</ToComplete></dd>
              <dt className="font-medium text-slate-900">Adresse</dt>
              <dd><ToComplete>adresse du siège</ToComplete></dd>
              <dt className="font-medium text-slate-900">SIREN</dt>
              <dd><ToComplete>numéro SIREN</ToComplete></dd>
              <dt className="font-medium text-slate-900">Directeur de la publication</dt>
              <dd><ToComplete>nom du directeur de la publication</ToComplete></dd>
              <dt className="font-medium text-slate-900">Contact</dt>
              <dd><ToComplete>adresse e-mail de contact</ToComplete></dd>
            </dl>
          </LegalSection>

          <LegalSection id="hebergement" title="Hébergement">
            <p>
              Le site est hébergé par Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis
              (<a href="https://vercel.com" target="_blank" className={linkClass} rel="noopener noreferrer">vercel.com<span className="sr-only"> (s&apos;ouvre dans un nouvel onglet)</span></a>).
            </p>
            <p>
              La base de données et l&apos;authentification sont hébergées par Supabase, dans la région Union européenne
              (Francfort, eu-central-1).
            </p>
          </LegalSection>

          <LegalSection id="prestataires" title="Prestataires techniques">
            <ul className="list-disc space-y-2 pl-5">
              <li>
                Mails transactionnels (codes de connexion, alertes de sécurité, délégation) : Brevo, édité par
                Sendinblue SAS, Paris, France.
              </li>
              <li>Protection contre les robots, lorsqu&apos;elle est activée : Cloudflare Turnstile.</li>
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
              Aucun dirigeant n&apos;est stocké : la comparaison au registre se fait en direct et seul son résultat est
              conservé.
            </p>
          </LegalSection>

          <LegalSection id="demo" title="Instance de démonstration">
            <p>
              L&apos;instance de démonstration contient uniquement des entreprises et des données fictives. Certaines
              vérifications y sont simulées. N&apos;y saisissez pas de vraies informations personnelles ou bancaires.
            </p>
          </LegalSection>

          <LegalSection id="donnees" title="Données personnelles et cookies">
            <p>
              Le traitement des données personnelles et l&apos;usage des cookies sont décrits dans
              la <Link href="/confidentialite" className={linkClass}>politique de confidentialité</Link>.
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
          { href: "/securite", title: "Sécurité et données", text: "Comment vos comptes et vos données sont protégés." },
          { href: "/accessibilite", title: "Accessibilité", text: "Ce qui est fait, les limites connues, et comment nous écrire." },
        ]}
      />
    </SiteShell>
  );
}
