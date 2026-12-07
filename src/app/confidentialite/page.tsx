import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { LockKeyhole } from "lucide-react";
import { SiteShell, PageHero } from "@/components/site/site-shell";
import { InPageToc, InShort, NextSteps, Section } from "@/components/site/kit";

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
  { href: "#responsable", label: "Responsable du traitement" },
  { href: "#donnees", label: "Données traitées" },
  { href: "#finalites", label: "Finalités et bases légales" },
  { href: "#destinataires", label: "Destinataires et hébergement" },
  { href: "#menaces", label: "Base de menaces partagée" },
  { href: "#conservation", label: "Durées de conservation" },
  { href: "#cookies", label: "Cookies" },
  { href: "#droits", label: "Vos droits" },
  { href: "#demo", label: "Instance de démonstration" },
];

/** Une seule alvéole au trait : la serrure du logo, vos données gardées. */
function PrivacyArt() {
  return (
    <div className="relative h-44 w-40">
      <svg viewBox="0 0 160 176" className="absolute inset-0 h-full w-full" fill="none">
        <polygon points="80,4 154,46 154,130 80,172 6,130 6,46" stroke="#ffffff" strokeWidth="1.5" strokeLinejoin="round" />
        <polygon points="80,22 138,55 138,121 80,154 22,121 22,55" stroke="#1a56cf" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
      <LockKeyhole aria-hidden className="absolute left-1/2 top-1/2 h-14 w-14 -translate-x-1/2 -translate-y-1/2 text-white" strokeWidth={1.25} />
    </div>
  );
}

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
    <SiteShell>
      <PageHero
        title="Politique de confidentialité"
        lead="Les données que Sentinelle traite, pourquoi, combien de temps, et comment exercer vos droits au titre du RGPD."
        updated="7 décembre 2026"
        art={<PrivacyArt />}
      />

      <Section tone="white" className="[&>div]:pb-0">
        <InShort
          items={[
            <>Pas de publicité, pas de revente, pas de traceur publicitaire : seulement les cookies nécessaires.</>,
            <>Un partenaire que vous acceptez ne voit que des indicateurs, jamais vos mails, IBAN ni montants.</>,
            <>Base de données dans l&apos;Union européenne (Francfort) ; site servi par Vercel (États-Unis).</>,
          ]}
        />
      </Section>

      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-14 sm:py-16 lg:grid-cols-[14rem_1fr] lg:gap-14">
        <div>
          <InPageToc items={TOC} />
        </div>

        <article className="min-w-0 max-w-prose text-base leading-relaxed text-slate-700">
          <p className="mb-12 text-lg">
            Sentinelle sert à vérifier l&apos;identité des entreprises et à protéger les TPE et PME contre la fraude.
            Cette page explique quelles données nous traitons, pourquoi, combien de temps, et comment exercer vos droits
            au titre du Règlement général sur la protection des données (RGPD).
          </p>

          <LegalSection id="responsable" title="Responsable du traitement">
            <p>
              Le service est édité par le projet étudiant Sentinelle, porté par le groupe BRUTECH (voir
              les <Link href="/mentions-legales" className={linkClass}>mentions légales</Link>).
              Contact pour toute question sur vos données : <ToComplete>à compléter : adresse e-mail de contact RGPD</ToComplete>.
            </p>
          </LegalSection>

          <LegalSection id="donnees" title="Données traitées">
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
          </LegalSection>

          <LegalSection id="finalites" title="Finalités et bases légales">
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
          </LegalSection>

          <LegalSection id="destinataires" title="Destinataires et hébergement">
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
          </LegalSection>

          <LegalSection id="menaces" title="Base de menaces partagée">
            <p>
              Les signalements de fraude (adresse mail, domaine, IBAN, téléphone, lien) sont agrégés entre les entreprises
              membres. Ils ne sont jamais publiés sous forme de liste en clair, et l&apos;identité de l&apos;entreprise qui
              signale n&apos;est jamais révélée. On ne peut que demander si une valeur précise est connue.
            </p>
            <p>
              Si vous pensez être signalé à tort, une procédure de contestation et de retrait est disponible dans
              l&apos;application, rubrique Protection.
            </p>
          </LegalSection>

          <LegalSection id="conservation" title="Durées de conservation">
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
          </LegalSection>

          <LegalSection id="cookies" title="Cookies">
            <p>
              Sentinelle n&apos;utilise que des cookies nécessaires à son fonctionnement. Aucun cookie de mesure
              d&apos;audience ni publicitaire n&apos;est déposé. Conformément aux lignes directrices de la CNIL sur les
              cookies, ces cookies strictement nécessaires ne demandent pas de consentement. Un bandeau vous en informe
              une fois, sans rien à accepter ni à refuser ; votre navigateur retient que vous l&apos;avez lu, dans son
              stockage local et sans cookie.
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
          </LegalSection>

          <LegalSection id="droits" title="Vos droits">
            <p>
              Vous disposez d&apos;un droit d&apos;accès, de rectification, d&apos;effacement, de limitation, d&apos;opposition
              et de portabilité sur vos données. Pour les exercer, écrivez à <ToComplete>à compléter : adresse e-mail de contact RGPD</ToComplete>.
            </p>
            <p>
              Si vous estimez que vos droits ne sont pas respectés, vous pouvez adresser une réclamation à la CNIL
              (<a href="https://www.cnil.fr" target="_blank" className={linkClass} rel="noopener noreferrer">cnil.fr<span className="sr-only"> (s&apos;ouvre dans un nouvel onglet)</span></a>).
            </p>
          </LegalSection>

          <LegalSection id="demo" title="Instance de démonstration">
            <p>
              L&apos;instance de démonstration ne contient que des données fictives et certaines vérifications y sont
              simulées. N&apos;y saisissez pas de vraies informations personnelles ou bancaires.
            </p>
          </LegalSection>

          <p className="mt-12 border-t border-slate-200 pt-6 text-sm text-slate-600">
            Voir aussi les <Link href="/mentions-legales" className={linkClass}>mentions légales</Link> et
            la <Link href="/accessibilite" className={linkClass}>déclaration d&apos;accessibilité</Link>.
          </p>
        </article>
      </div>

      <NextSteps
        items={[
          { href: "/securite", title: "Sécurité et données", text: "Comment vos comptes sont protégés, ce qui est réel et ce qui est simulé." },
          { href: "/questions", title: "Questions fréquentes", text: "Les réponses courtes sur vos données, le prix et les partenaires." },
          { href: "/mentions-legales", title: "Mentions légales", text: "Éditeur, hébergement et prestataires techniques." },
        ]}
      />
    </SiteShell>
  );
}
