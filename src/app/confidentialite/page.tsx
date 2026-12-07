import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { OnboardingShell } from "@/components/onboarding/shell";

export const metadata: Metadata = {
  title: "Politique de confidentialité",
  description: "Données traitées par Sentinelle, finalités, durées de conservation, cookies et droits RGPD.",
  robots: { index: true, follow: true },
};

/** Information manquante ou à valider par l'équipe avant la mise en ligne réelle. */
function ToComplete({ children }: { children: ReactNode }) {
  return (
    <mark className="rounded bg-amber-100 px-1 py-0.5 font-medium text-amber-900 ring-1 ring-amber-300">
      [{children}]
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

const DATA: { title: string; items: string }[] = [
  { title: "Votre compte", items: "prénom, nom, fonction, adresse mail professionnelle, téléphone de confiance." },
  {
    title: "Votre entreprise",
    items: "SIREN, raison sociale, adresse, noms de domaine, IBAN déclarés et certifiés.",
  },
  {
    title: "Vos partenaires et vos alertes",
    items:
      "fiches des partenaires et de leurs interlocuteurs, éléments soumis à l'analyse (métadonnées des mails, IBAN et montants des paiements, factures reçues), alertes et raisons de chaque alerte.",
  },
  { title: "Journal d'audit", items: "qui a fait quelle action sensible, quand et sur quel objet." },
  {
    title: "Appareils connectés",
    items:
      "empreinte d'un cookie aléatoire et réseau tronqué en /24. L'adresse IP complète n'est jamais conservée.",
  },
  { title: "Limites d'usage", items: "compteurs de tentatives, pour freiner les robots et les attaques." },
];

const RETENTION: { what: string; how: string }[] = [
  { what: "Compte et données de l'entreprise", how: "pendant toute la durée du contrat" },
  { what: "Journal d'audit", how: "1 an" },
  { what: "Appareils connectés", how: "jusqu'à la déconnexion de l'appareil" },
  { what: "Limites d'usage", how: "1 jour au plus (purge automatique)" },
];

export default function ConfidentialitePage() {
  return (
    <OnboardingShell>
      <article className="max-w-prose text-base leading-relaxed text-slate-700">
        <h1 className="text-balance text-3xl font-bold tracking-tight text-slate-900">Politique de confidentialité</h1>
        <p className="mt-2 text-sm text-slate-600">Dernière mise à jour : 7 décembre 2026</p>
        <p className="mt-6">
          Sentinelle sert à vérifier l&apos;identité des entreprises et à protéger les TPE et PME contre la fraude.
          Cette page explique quelles données nous traitons, pourquoi, combien de temps, et comment exercer vos droits
          au titre du Règlement général sur la protection des données (RGPD).
        </p>

        <Section id="responsable" title="Responsable du traitement">
          <p>
            Le service est édité par le projet étudiant Sentinelle, porté par le groupe BRUTECH (voir
            les <Link href="/mentions-legales" className={linkClass}>mentions légales</Link>).
            Contact pour toute question sur vos données : <ToComplete>à compléter : adresse e-mail de contact RGPD</ToComplete>.
          </p>
        </Section>

        <Section id="donnees" title="Données traitées">
          <ul className="space-y-3">
            {DATA.map((d) => (
              <li key={d.title}>
                <span className="font-medium text-slate-900">{d.title} :</span> {d.items}
              </li>
            ))}
          </ul>
          <p>
            Pour vérifier une entreprise, nous interrogeons des sources publiques (Sirene, Registre national des
            entreprises, BODACC, VIES, Base Adresse Nationale, RDAP). Aucun dirigeant n&apos;est stocké : la
            comparaison au registre se fait en direct et seul son résultat est conservé.
          </p>
        </Section>

        <Section id="finalites" title="Finalités et bases légales">
          <ul className="list-disc space-y-2 pl-5">
            <li>
              Vérifier l&apos;identité des entreprises et des personnes qui les représentent : exécution du contrat.
            </li>
            <li>
              Protéger contre la fraude (faux changement de RIB, usurpation, hameçonnage) : exécution du contrat et
              intérêt légitime à prévenir la fraude.
            </li>
            <li>Assurer la sécurité des comptes (appareils, limites d&apos;usage, journal d&apos;audit) : intérêt légitime.</li>
          </ul>
          <p>
            Pas de publicité, pas de revente de données, pas de traceur publicitaire. Sentinelle alerte mais ne bloque
            jamais : une personne décide toujours.
          </p>
        </Section>

        <Section id="destinataires" title="Destinataires et hébergement">
          <p>
            Les données d&apos;une entreprise ne sont visibles que par ses membres. Un partenaire (cabinet, assureur,
            banque) que vous avez accepté ne voit que des indicateurs agrégés, jamais vos mails, IBAN ni montants.
          </p>
          <ul className="list-disc space-y-2 pl-5">
            <li>Base de données et authentification : Supabase, région Union européenne (Francfort).</li>
            <li>Hébergement du site : Vercel Inc. (États-Unis).</li>
            <li>Mails transactionnels : Brevo (Sendinblue SAS, France).</li>
            <li>Protection contre les robots, lorsqu&apos;elle est activée : Cloudflare Turnstile.</li>
          </ul>
        </Section>

        <Section id="menaces" title="Base de menaces partagée">
          <p>
            Les signalements de fraude (adresse mail, domaine, IBAN, téléphone, lien) sont agrégés entre les entreprises
            membres. Ils ne sont jamais publiés sous forme de liste en clair, et l&apos;identité de l&apos;entreprise qui
            signale n&apos;est jamais révélée. On ne peut que demander si une valeur précise est connue.
          </p>
          <p>
            Si vous pensez être signalé à tort, une procédure de contestation et de retrait est disponible dans
            l&apos;application, rubrique Protection.
          </p>
        </Section>

        <Section id="conservation" title="Durées de conservation">
          <p>
            Ces durées sont indicatives et restent <ToComplete>à valider</ToComplete> avant la mise en service réelle.
          </p>
          <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[max-content_1fr]">
            {RETENTION.map((r) => (
              <div key={r.what} className="contents">
                <dt className="font-medium text-slate-900">{r.what}</dt>
                <dd>{r.how}</dd>
              </div>
            ))}
          </dl>
        </Section>

        <Section id="cookies" title="Cookies">
          <p>
            Sentinelle n&apos;utilise que des cookies nécessaires à son fonctionnement. Aucun cookie de mesure
            d&apos;audience ni publicitaire n&apos;est déposé. Conformément aux lignes directrices de la CNIL sur les
            cookies, ces cookies strictement nécessaires ne demandent pas de consentement : c&apos;est pourquoi aucun
            bandeau ne vous est présenté.
          </p>
          <ul className="list-disc space-y-2 pl-5">
            <li>Session de connexion (Supabase) : vous garder connecté de façon sécurisée.</li>
            <li>
              <code className="font-mono text-sm">stl_device</code> : reconnaître votre appareil pour vous alerter
              d&apos;une connexion depuis un nouvel appareil.
            </li>
            <li>
              <code className="font-mono text-sm">sentinelle_demo</code> : dans la démonstration uniquement, retenir si
              Sentinelle est activé ou désactivé dans le bureau simulé.
            </li>
          </ul>
        </Section>

        <Section id="droits" title="Vos droits">
          <p>
            Vous disposez d&apos;un droit d&apos;accès, de rectification, d&apos;effacement, de limitation, d&apos;opposition
            et de portabilité sur vos données. Pour les exercer, écrivez à <ToComplete>à compléter : adresse e-mail de contact RGPD</ToComplete>.
          </p>
          <p>
            Si vous estimez que vos droits ne sont pas respectés, vous pouvez adresser une réclamation à la CNIL
            (<a href="https://www.cnil.fr" className={linkClass} rel="noopener noreferrer">cnil.fr</a>).
          </p>
        </Section>

        <Section id="demo" title="Instance de démonstration">
          <p>
            L&apos;instance de démonstration ne contient que des données fictives et certaines vérifications y sont
            simulées. N&apos;y saisissez pas de vraies informations personnelles ou bancaires.
          </p>
        </Section>
      </article>
    </OnboardingShell>
  );
}
