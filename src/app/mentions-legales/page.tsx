import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { OnboardingShell } from "@/components/onboarding/shell";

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

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="mt-10">
      <h2 id={id} className="text-balance text-xl font-semibold text-slate-900">{title}</h2>
      <div className="mt-3 space-y-3">{children}</div>
    </section>
  );
}

const linkClass = "font-medium text-brand-800 underline underline-offset-2 hover:text-brand-900";

export default function MentionsLegalesPage() {
  return (
    <OnboardingShell>
      <article className="max-w-prose text-base leading-relaxed text-slate-700">
        <h1 className="text-balance text-3xl font-bold tracking-tight text-slate-900">Mentions légales</h1>
        <p className="mt-2 text-sm text-slate-600">Dernière mise à jour : 7 décembre 2026</p>
        <p className="mt-6">
          Ces informations sont publiées en application de l&apos;article 6-III de la loi n° 2004-575 du 21 juin 2004
          pour la confiance dans l&apos;économie numérique (LCEN).
        </p>

        <Section id="editeur" title="Éditeur du site">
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
        </Section>

        <Section id="hebergement" title="Hébergement">
          <p>
            Le site est hébergé par Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis
            (<a href="https://vercel.com" className={linkClass} rel="noopener noreferrer">vercel.com</a>).
          </p>
          <p>
            La base de données et l&apos;authentification sont hébergées par Supabase, dans la région Union européenne
            (Francfort, eu-central-1).
          </p>
        </Section>

        <Section id="prestataires" title="Prestataires techniques">
          <ul className="list-disc space-y-2 pl-5">
            <li>
              Mails transactionnels (codes de connexion, alertes de sécurité, délégation) : Brevo, édité par
              Sendinblue SAS, Paris, France.
            </li>
            <li>Protection contre les robots, lorsqu&apos;elle est activée : Cloudflare Turnstile.</li>
          </ul>
        </Section>

        <Section id="sources" title="Sources de données publiques">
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
        </Section>

        <Section id="demo" title="Instance de démonstration">
          <p>
            L&apos;instance de démonstration contient uniquement des entreprises et des données fictives. Certaines
            vérifications y sont simulées. N&apos;y saisissez pas de vraies informations personnelles ou bancaires.
          </p>
        </Section>

        <Section id="donnees" title="Données personnelles et cookies">
          <p>
            Le traitement des données personnelles et l&apos;usage des cookies sont décrits dans
            la <Link href="/confidentialite" className={linkClass}>politique de confidentialité</Link>.
          </p>
        </Section>
      </article>
    </OnboardingShell>
  );
}
