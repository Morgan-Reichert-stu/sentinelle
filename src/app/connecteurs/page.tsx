import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Braces, FileSpreadsheet, Mail, ReceiptText, UsersRound, Contact } from "lucide-react";
import { SiteShell, PageHero } from "@/components/site/site-shell";
import { env } from "@/lib/env";
import { HoverLink } from "@/components/site/hover-link";

export const metadata: Metadata = {
  title: "Connecteurs et API | Sentinelle",
  description:
    "Ce que Sentinelle sait déjà recevoir de vos outils, ce qui est en construction, et l'API publique pour vérifier un IBAN ou un mail avant d'agir.",
};

/**
 * PAGE PUBLIQUE « Connecteurs et API ». Strictement ce qui existe dans le code :
 *  - Disponible : API publique (src/app/api/v1/*), import du FEC (src/app/(app)/import).
 *  - En construction : connecteurs src/core/integrations/connectors/* (logiciel RH, plateforme de facturation
 *    électronique, CRM) : contrat et traduction vers le modèle pivot écrits, pas encore branchés sur un éditeur.
 * Aucun outil sans code, aucun logo de marque.
 */
type Status = "Disponible" | "En construction";

const CONNECTORS: { icon: typeof Mail; name: string; brings: string; use: string; status: Status }[] = [
  {
    icon: Braces,
    name: "API publique",
    brings: "Mails reçus, nouveaux IBAN, paiements préparés, factures, depuis n'importe quel outil.",
    use: "Chaque événement est analysé dès réception, comme un mail arrivé dans Sentinelle.",
    status: "Disponible",
  },
  {
    icon: FileSpreadsheet,
    name: "Fichier des écritures comptables (FEC)",
    brings: "Vos fournisseurs et vos règlements passés (date et montant).",
    use: "Sentinelle connaît vos habitudes de paiement dès le premier jour. Le fichier est lu dans votre navigateur ; seuls les fournisseurs et leurs règlements sont envoyés.",
    status: "Disponible",
  },
  {
    icon: ReceiptText,
    name: "Plateforme de facturation électronique",
    brings: "Une copie des données de chaque facture reçue (norme EN 16931), dont l'IBAN de paiement.",
    use: "L'IBAN de la facture est comparé à celui que le fournisseur a certifié, avant le paiement.",
    status: "En construction",
  },
  {
    icon: UsersRound,
    name: "Logiciel RH",
    brings: "Arrivées, départs, congés et déplacements de l'équipe.",
    use: "Un départ coupe l'accès. Une demande « urgente » d'un dirigeant en déplacement pèse plus lourd dans l'analyse.",
    status: "En construction",
  },
  {
    icon: Contact,
    name: "CRM",
    brings: "Les changements de coordonnées bancaires de vos clients et fournisseurs.",
    use: "Un nouvel IBAN saisi dans le CRM arrive dans « À traiter » s'il ne correspond pas à ce que le tiers a certifié.",
    status: "En construction",
  },
];

const ENDPOINTS = [
  { path: "POST /api/v1/checks", scope: "checks:read", text: "Vérifie un IBAN ou une adresse mail pour un tiers, avant d'agir. Réponse immédiate, sans IA." },
  { path: "POST /api/v1/events", scope: "events:write", text: "Envoie un événement au format commun de Sentinelle : mail, IBAN, paiement, facture, salarié, absence." },
  { path: "POST /api/v1/webhooks/{connecteur}", scope: "events:write", text: "Reçoit un événement dans le format propre de l'outil ; le connecteur le traduit." },
];

// L'adresse de l'instance qui affiche la page (réelle ou démo), jamais une adresse codée en dur
const CURL = `curl -X POST ${env.APP_URL.replace(/\/$/, "")}/api/v1/checks \\
  -H "Authorization: Bearer stl_live_…" \\
  -H "Content-Type: application/json" \\
  -d '{
    "iban": "<IBAN reçu>",
    "email": "<adresse de l'expéditeur>",
    "counterparty": { "siren": "<SIREN du fournisseur>" }
  }'`;

const RESPONSE = `{
  "verdict": "danger",
  "advice": "Ne pas payer ni modifier de coordonnées avant vérification auprès du tiers, par un canal déjà connu.",
  "signals": [
    {
      "code": "network.uncertified_iban",
      "severity": "danger",
      "label": "IBAN NON déclaré par le partenaire (Réseau Sentinelle)"
    }
  ]
}`;

function StatusTag({ status }: { status: Status }) {
  return status === "Disponible" ? (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-emerald-50 px-2.5 py-0.5 text-sm font-medium text-emerald-800 ring-1 ring-inset ring-emerald-200">
      <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
      Disponible
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-amber-50 px-2.5 py-0.5 text-sm font-medium text-amber-900 ring-1 ring-inset ring-amber-200">
      <span aria-hidden className="h-1.5 w-1.5 rounded-full border border-amber-700" />
      En construction
    </span>
  );
}

function Code({ label, children, wrap }: { label: string; children: string; wrap?: boolean }) {
  return (
    <figure className="min-w-0">
      <figcaption className="mb-2 text-sm font-semibold text-slate-600">{label}</figcaption>
      <pre tabIndex={0} className={`${wrap ? "whitespace-pre-wrap break-words" : "overflow-x-auto"} rounded-lg bg-brand-900 p-4 font-mono text-[13px] leading-relaxed text-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700`}>
        <code>{children}</code>
      </pre>
    </figure>
  );
}

function Section({ id, title, lead, children, tinted }: { id: string; title: string; lead?: ReactNode; children: ReactNode; tinted?: boolean }) {
  return (
    <section aria-labelledby={id} className={tinted ? "border-y border-brand-100 bg-brand-50" : ""}>
      <div className="mx-auto max-w-6xl px-6 py-16">
        <h2 id={id} className="text-balance text-3xl font-semibold tracking-tight text-slate-900">{title}</h2>
        {lead && <p className="mt-3 max-w-2xl text-lg leading-relaxed text-slate-600">{lead}</p>}
        <div className="mt-10">{children}</div>
      </div>
    </section>
  );
}

export default function ConnectorsPage() {
  return (
    <SiteShell>
      <PageHero
        title="Connecteurs et API"
        lead="Sentinelle juge mieux quand il connaît vos fournisseurs, vos habitudes et votre équipe. Voici ce qu'il sait recevoir aujourd'hui, et ce qui est en construction."
      />

      <Section id="etat" title="Ce qui existe, ce qui se construit">
        <dl className="mb-8 grid max-w-3xl gap-4 text-[15px] sm:grid-cols-2">
          <div>
            <dt><StatusTag status="Disponible" /></dt>
            <dd className="mt-2 text-slate-600">Utilisable aujourd&apos;hui, avec vos vraies données.</dd>
          </div>
          <div>
            <dt><StatusTag status="En construction" /></dt>
            <dd className="mt-2 text-slate-600">La traduction vers Sentinelle est écrite et reçoit déjà des événements par webhook&nbsp;; le branchement sur votre éditeur reste à faire.</dd>
          </div>
        </dl>
        <ul className="divide-y divide-slate-200 border-y border-slate-200">
          {CONNECTORS.map((c) => (
            <li key={c.name} className="grid gap-3 py-6 md:grid-cols-[minmax(0,16rem)_1fr_auto] md:gap-8">
              <h3 className="flex items-start gap-3 text-lg font-semibold text-slate-900">
                <c.icon aria-hidden className="mt-1 h-5 w-5 shrink-0 text-brand-700" />
                {c.name}
              </h3>
              <div className="max-w-xl space-y-1.5 text-[15px] leading-relaxed">
                <p className="text-slate-900">{c.brings}</p>
                <p className="text-slate-600">{c.use}</p>
              </div>
              <div className="md:pt-0.5"><StatusTag status={c.status} /></div>
            </li>
          ))}
        </ul>
        <p className="mt-6 max-w-2xl text-[15px] leading-relaxed text-slate-600">
          Votre outil n&apos;est pas dans la liste&nbsp;? S&apos;il sait envoyer un webhook ou appeler une API, il peut
          transmettre ses événements à Sentinelle dès aujourd&apos;hui.
        </p>
      </Section>

      <Section id="pour-vous" title="Ce que ça change pour vous" tinted>
        <div className="grid gap-12 lg:grid-cols-2">
          <div className="max-w-xl">
            <h3 className="text-xl font-semibold text-slate-900">Un seul langage, quel que soit l&apos;outil</h3>
            <p className="mt-3 text-[17px] leading-relaxed text-slate-700">
              Chaque outil décrit un fournisseur à sa façon. Sentinelle traduit tout dans un format commun avant de
              l&apos;analyser. Changer de logiciel ne change donc rien à votre protection&nbsp;: les règles, les alertes et
              l&apos;historique restent les mêmes.
            </p>
          </div>
          <div className="max-w-xl">
            <h3 className="text-xl font-semibold text-slate-900">Un fournisseur, une seule fiche</h3>
            <p className="mt-3 text-[17px] leading-relaxed text-slate-700">
              Le même fournisseur apparaît dans votre comptabilité, votre CRM et vos mails. Sentinelle le reconnaît, dans
              cet ordre&nbsp;: identifiant de l&apos;outil, SIREN, numéro de TVA, IBAN, domaine, puis nom. Vous gardez une seule
              fiche, sans doublon. Renvoyer deux fois le même événement ne crée rien de plus.
            </p>
          </div>
        </div>
      </Section>

      <Section id="messagerie" title="Vos mails, en lecture seule">
        <div className="max-w-2xl space-y-4 text-[17px] leading-relaxed text-slate-700">
          <p>
            Sentinelle reçoit une copie des mails à analyser&nbsp;: expéditeur, objet, texte et en-têtes
            d&apos;authentification. Il ne peut ni envoyer, ni supprimer, ni déplacer un mail.
          </p>
          <p>
            Il n&apos;agit jamais à votre place&nbsp;: il alerte, il ne bloque pas. Aujourd&apos;hui, les mails arrivent par
            l&apos;API publique&nbsp;; nous n&apos;avons pas encore de connecteur direct pour une messagerie.
          </p>
        </div>
      </Section>

      <Section
        id="api"
        title="L'API publique"
        tinted
        lead={
          <>
            Créez une clé dans Réglages, API et intégrations. Sa création se confirme sur votre téléphone. Chaque clé a ses
            portées et se limite à 60 requêtes par minute.
          </>
        }
      >
        <dl className="divide-y divide-brand-100 border-y border-brand-100">
          {ENDPOINTS.map((e) => (
            <div key={e.path} className="grid gap-2 py-4 md:grid-cols-[minmax(0,22rem)_1fr] md:gap-8">
              <dt className="min-w-0">
                <code className="break-words font-mono text-[15px] font-semibold text-brand-900">{e.path}</code>
                <span className="mt-1 block text-sm text-slate-600">
                  Portée <code className="font-mono">{e.scope}</code>
                </span>
              </dt>
              <dd className="max-w-xl text-[15px] leading-relaxed text-slate-700">{e.text}</dd>
            </div>
          ))}
        </dl>

        <h3 className="mt-12 text-xl font-semibold text-slate-900">Vérifier un IBAN avant de l&apos;enregistrer</h3>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-slate-700">
          Votre logiciel interroge Sentinelle au moment où quelqu&apos;un saisit un nouvel IBAN. La réponse dit quoi faire, et
          pourquoi.
        </p>
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <Code label="Requête">{CURL}</Code>
          <Code wrap label="Réponse, quand l'IBAN n'est pas celui du fournisseur">{RESPONSE}</Code>
        </div>
        <p className="mt-6 max-w-2xl text-[15px] leading-relaxed text-slate-600">
          Remplacez <code className="font-mono text-slate-900">stl_live_…</code> par votre clé. Une clé absente, révoquée ou sans
          la bonne portée reçoit une erreur claire, au format JSON.
        </p>
      </Section>

      <section aria-labelledby="suite" className="bg-brand-900 text-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-8 px-6 py-14 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 id="suite" className="text-balance text-2xl font-semibold tracking-tight sm:text-3xl">
              Commencez par la page de votre entreprise
            </h2>
            <p className="mt-3 max-w-xl text-brand-100">
              Gratuit pour votre entreprise. Les connecteurs s&apos;ajoutent ensuite, dans Réglages.
            </p>
          </div>
          <div className="flex flex-col items-start gap-4">
            <HoverLink href="/signup" variant="light">Créer la page de mon entreprise</HoverLink>
            <Link href="/comment-ca-marche" className="font-semibold text-white underline underline-offset-4 hover:text-brand-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
              Voir comment ça marche
            </Link>
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
