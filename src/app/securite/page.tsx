import type { Metadata } from "next";
import { SceneValidation } from "@/components/illustrations/scenes";
import type { ReactNode } from "react";
import Link from "next/link";
import { Laptop, Smartphone } from "lucide-react";
import { SiteShell, PageHero } from "@/components/site/site-shell";
import { HoverLink } from "@/components/site/hover-link";
import { Alveole, Section, SectionTitle, InShort, HexList, StatusBadge, InPageToc, NextSteps } from "@/components/site/kit";
import { SecurityLayersArt } from "./art";
import { TechDetails } from "./tech-details";

export const metadata: Metadata = {
  title: "Sécurité et données",
  description:
    "Les quatre protections de votre espace Sentinelle, le cloisonnement des données de chaque entreprise, nos prestataires et ce qui est encore en construction.",
};

/**
 * PAGE PUBLIQUE « Sécurité et données » (/securite).
 * Lecteurs : dirigeant de TPE (que deviennent mes données ?) et responsable sécurité d'une banque partenaire (preuves).
 * Contenu tiré de docs/SECURITE-COMPTES.md et docs/DATABASE.md : rien n'est affirmé qui ne soit dans le code.
 * Phrase simple pour le dirigeant ; le détail technique (RLS, empreintes) reste dans des blocs repliables.
 */

const linkOnNight = "font-medium text-white underline underline-offset-4 hover:text-brand-100";

const LAYERS: { t: string; d: ReactNode; tech?: ReactNode }[] = [
  {
    t: "Un code sur l'adresse professionnelle",
    d: "Pour vous connecter, vous recevez un code à 6 chiffres, valable 10 minutes, sur votre adresse de travail. Les messageries personnelles sont refusées. Le message d'erreur ne dit jamais si un compte existe.",
  },
  {
    t: "La double authentification",
    d: "Activée avec une application d'authentification, elle est demandée à chaque connexion. Pour les dirigeants, administrateurs, responsables et comptables, elle est obligatoire avant toute action bancaire.",
    tech: "Codes à usage unique basés sur le temps (TOTP, RFC 6238). Un administrateur peut la réinitialiser depuis la gestion de l'équipe.",
  },
  {
    t: "L'appareil reconnu",
    d: "Chaque nouvel appareil déclenche un mail « Nouvelle connexion ». Depuis Réglages, vous déconnectez un appareil précis, ou tous d'un coup.",
    tech: "L'appareil est reconnu par une empreinte, avec un réseau tronqué (/24) : on reconnaît le réseau, jamais la personne.",
  },
  {
    t: "La validation sur le téléphone",
    d: "Publier un RIB, déclarer un IBAN ou créer une clé d'API se confirme sur votre téléphone de confiance, associé par QR code. Un simple « Accepter » ne suffit pas : il faut taper le code affiché à l'écran.",
  },
];

const VISIBILITY: { t: string; d: ReactNode; tech?: ReactNode }[] = [
  {
    t: "Chaque entreprise chez elle",
    d: "Une entreprise ne lit jamais les données d'une autre. L'écran ne fait pas que les cacher : la base de données elle-même refuse.",
    tech: "Sécurité au niveau des lignes (Row Level Security, RLS) sur chaque table. Les rôles sont vérifiés trois fois : l'écran masque, le serveur refuse, la base refuse.",
  },
  {
    t: "Vos partenaires ne voient que des indicateurs",
    d: "Un cabinet, un assureur ou une banque que vous avez accepté voit votre niveau de certification, votre score de résilience et le nombre d'alertes par gravité. Jamais vos mails, vos IBAN ni vos montants. Vous retirez cet accès quand vous voulez.",
  },
  {
    t: "La base de menaces n'est pas une liste",
    d: "On peut seulement demander si une valeur précise est connue : personne ne peut parcourir la base. Personne ne sait qui a signalé. Une seule entreprise ne suffit pas à confirmer un signalement, et toute personne signalée peut contester.",
    tech: "Adresses, domaines, IBAN et numéros signalés sont stockés sous forme d'empreinte (hachage), jamais en clair.",
  },
  {
    t: "Un journal de chaque action sensible",
    d: "Qui a fait quoi, quand et sur quel objet : chaque étape est inscrite au journal d'audit. Les utilisateurs ne peuvent ni le modifier ni l'effacer.",
  },
];

const HOSTING: { who: string; what: string; where: string }[] = [
  { who: "Supabase", what: "Base de données et authentification", where: "Union européenne (Francfort)" },
  { who: "Vercel", what: "Hébergement du site et de l'application", where: "Vercel Inc., États-Unis" },
  { who: "Brevo", what: "Mails de connexion et de sécurité", where: "Sendinblue SAS, France" },
  { who: "Cloudflare Turnstile", what: "Protection contre les robots", where: "Seulement quand elle est activée" },
];

const SOURCES: { name: string; use: string }[] = [
  { name: "Sirene (INSEE)", use: "l'entreprise existe et elle est active" },
  { name: "Registre national des entreprises", use: "la personne qui s'inscrit est bien dirigeante" },
  { name: "BODACC", use: "procédure collective, radiation, changement récent" },
  { name: "VIES", use: "le numéro de TVA intracommunautaire" },
  { name: "Base Adresse Nationale", use: "l'adresse du siège" },
];

const NOT_YET: { t: string; d: string }[] = [
  {
    t: "Vérification d'identité à distance",
    d: "Par un prestataire certifié par l'ANSSI, à brancher. L'attestation par le cabinet ou la banque, elle, fonctionne déjà.",
  },
  {
    t: "Code envoyé par courrier au siège",
    d: "L'envoi de la lettre par un prestataire reste à brancher.",
  },
  {
    t: "Titulaire de l'IBAN par connexion bancaire",
    d: "Via un agrégateur agréé DSP2, à brancher. La comparaison avec la raison sociale est prête, et l'attestation de la banque fonctionne déjà.",
  },
];

const TOC = [
  { href: "#acces", label: "Qui peut entrer dans votre espace" },
  { href: "#cloisonnement", label: "Ce que chacun peut voir" },
  { href: "#donnees", label: "Ce que nous gardons, et où" },
  { href: "#sources", label: "Vérifié aux sources officielles" },
  { href: "#en-construction", label: "En construction" },
  { href: "#documents", label: "Les textes qui nous engagent" },
];

/** Illustration : l'ordinateur affiche un code à 2 chiffres, la personne le tape sur son téléphone. */
function NumberMatching() {
  return (
    <figure className="mt-12 rounded-2xl bg-brand-900 p-6 text-white sm:p-8">
      <div aria-hidden="true" className="flex flex-col items-stretch justify-center gap-4 md:flex-row md:gap-6">
        <div className="flex flex-col rounded-2xl bg-white/5 p-5 ring-1 ring-white/15 md:w-80">
          <div className="flex items-center gap-2 text-sm text-brand-100">
            <span className="grid h-6 w-6 place-items-center rounded-full bg-white text-xs font-bold text-brand-900">1</span>
            <Laptop className="h-4 w-4" />
            <span>Sur l&apos;ordinateur</span>
          </div>
          <p className="mt-4 text-sm text-brand-100">Publier le RIB certifié. Tapez ce code sur votre téléphone :</p>
          <p className="mt-2 font-mono text-6xl font-semibold tracking-[0.2em] text-white">47</p>
        </div>
        <div className="flex items-center justify-center gap-3 py-5 text-sm font-medium text-beacon-300 md:flex-col md:py-0">
          <svg viewBox="0 0 56 16" className="h-4 w-14 rotate-90 md:rotate-0" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 8h50M45 2l7 6-7 6" />
          </svg>
          <span>vous le tapez</span>
        </div>
        <div className="flex flex-col rounded-2xl bg-white p-5 text-slate-900 shadow-lg md:w-72">
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <span className="grid h-6 w-6 place-items-center rounded-full bg-brand-900 text-xs font-bold text-white">2</span>
            <Smartphone className="h-4 w-4" />
            <span>Sur le téléphone</span>
          </div>
          <p className="mt-3 text-sm font-medium">Publier le RIB certifié ?</p>
          <div className="mt-3 flex gap-2">
            {["4", "7"].map((n) => (
              <span key={n} className="grid h-12 w-10 place-items-center rounded-lg border-2 border-brand-700 font-mono text-2xl font-semibold">
                {n}
              </span>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold">
            <span className="rounded-full bg-brand-700 px-3 py-1.5 text-white">Valider</span>
            <span className="rounded-full px-3 py-1.5 text-slate-600 ring-1 ring-slate-300">Ce n&apos;est pas moi</span>
          </div>
        </div>
      </div>
      <figcaption className="mx-auto mt-8 max-w-[64ch] text-center text-sm leading-relaxed text-brand-100">
        Exemple de validation sur le téléphone : l&apos;ordinateur affiche un code à 2 chiffres, vous le tapez sur votre
        téléphone. Le code vit 2 minutes, accepte 3 essais et ne sert qu&apos;une fois. Il est lié à la valeur validée : un
        autre IBAN exigerait un autre code. « Ce n&apos;est pas moi » refuse l&apos;action et l&apos;inscrit au journal
        d&apos;audit.
      </figcaption>
    </figure>
  );
}

export default function SecuritePage() {
  return (
    <SiteShell>
      <PageHero
        title="Sécurité et données"
        lead="Sentinelle garde des informations sensibles : vos partenaires, vos IBAN, vos alertes. Voici comment nous les protégeons, où elles sont stockées, et ce qui est encore en construction."
        updated="7 décembre 2026"
        art={<SceneValidation className="h-auto w-full max-w-md lg:w-[30rem] lg:max-w-none" />}
      />

      <Section>
        <div className="grid gap-10 lg:grid-cols-[1fr_17rem] lg:gap-16">
          <div>
            <InShort
              items={[
                "Un mot de passe volé ne suffit pas : quatre protections successives gardent l'entrée de votre espace.",
                "Chaque entreprise ne voit que ses données. Vos partenaires voient des indicateurs, jamais vos mails ni vos IBAN.",
                "Vos données servent à prévenir la fraude : pas de publicité, pas de revente.",
              ]}
            />
            <SecurityLayersArt className="mx-auto mt-10 h-auto w-full max-w-md" />
          </div>
          <InPageToc items={TOC} />
        </div>
      </Section>

      <Section id="acces" tone="sky" labelledBy="acces-titre">
        <SectionTitle
          id="acces-titre"
          title="Qui peut entrer dans votre espace"
          lead="Chaque couche ajoute une preuve que c'est bien vous. Les quatre sont en service."
        />
        <ol className="mt-10 grid gap-5 md:grid-cols-2">
          {LAYERS.map((a, i) => (
            <li key={a.t} className="rounded-2xl border border-brand-100 bg-white p-6">
              <div className="flex items-start gap-4">
                <Alveole tone="brand" className="h-11 w-10 text-sm font-semibold text-white">
                  <span className="font-mono">{i + 1}</span>
                </Alveole>
                <div className="min-w-0">
                  <h3 className="text-balance text-lg font-semibold text-slate-900">{a.t}</h3>
                  <div className="mt-1.5"><StatusBadge status="available" /></div>
                </div>
              </div>
              <p className="mt-4 leading-relaxed text-slate-700">{a.d}</p>
              {a.tech && <TechDetails>{a.tech}</TechDetails>}
            </li>
          ))}
        </ol>
        <NumberMatching />
        <div className="mt-10 max-w-[68ch]">
          <p className="leading-relaxed text-slate-700">
            Contre les robots, la connexion, l&apos;inscription et les recherches publiques limitent le nombre
            d&apos;essais.
          </p>
          <TechDetails>
            Limites d&apos;usage par adresse IP et par compte visé, enregistrées en base de données. Un CAPTCHA
            (Cloudflare Turnstile) s&apos;ajoute quand il est activé.
          </TechDetails>
        </div>
      </Section>

      <Section id="cloisonnement" labelledBy="cloisonnement-titre">
        <SectionTitle id="cloisonnement-titre" title="Ce que chacun peut voir" lead="Vos données restent les vôtres, y compris face à vos partenaires." />
        <div className="mt-10 grid gap-x-12 gap-y-10 md:grid-cols-2">
          {VISIBILITY.map((v) => (
            <div key={v.t} className="max-w-[60ch]">
              <h3 className="flex items-center gap-3 text-balance text-lg font-semibold text-slate-900">
                <Alveole tone="brand" outline className="h-4 w-3.5" />
                {v.t}
              </h3>
              <p className="mt-2 leading-relaxed text-slate-700">{v.d}</p>
              {v.tech && <TechDetails>{v.tech}</TechDetails>}
            </div>
          ))}
        </div>
      </Section>

      <Section id="donnees" tone="sky" labelledBy="donnees-titre">
        <SectionTitle
          id="donnees-titre"
          title="Ce que nous gardons, et où"
          lead="Nous gardons ce qui sert à juger une situation, rien de plus. Les données servent à prévenir la fraude : pas de publicité, pas de revente."
        />
        <div className="mt-10 grid gap-12 lg:grid-cols-[1fr_1.1fr]">
          <div className="max-w-[60ch]">
            <h3 className="text-lg font-semibold text-slate-900">Le minimum nécessaire</h3>
            <HexList
              className="mt-4"
              items={[
                "L'annuaire ne contient que des entreprises, sans aucun nom de dirigeant.",
                "Le dirigeant est comparé en direct au registre : seul le résultat est gardé.",
                "Un appareil est reconnu sans identifier la personne.",
                "Une clé d'API ne s'affiche qu'une fois, à sa création.",
              ]}
            />
            <TechDetails>
              Appareils : empreinte de l&apos;appareil et réseau tronqué (/24). Clés d&apos;API et liens d&apos;invitation :
              stockés sous forme d&apos;empreinte, jamais en clair.
            </TechDetails>
          </div>
          <div>
            <h3 className="text-lg font-semibold text-slate-900">Nos prestataires</h3>
            <dl className="mt-4 grid gap-3 sm:grid-cols-2">
              {HOSTING.map((h) => (
                <div key={h.who} className="rounded-xl border border-brand-100 bg-white p-4">
                  <dt className="font-semibold text-slate-900">{h.who}</dt>
                  <dd className="mt-1 text-sm leading-relaxed text-slate-700">{h.what}</dd>
                  <dd className="mt-2 text-sm font-medium text-brand-800">{h.where}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </Section>

      <Section id="sources" labelledBy="sources-titre">
        <SectionTitle
          id="sources-titre"
          title="Vérifié aux sources officielles"
          lead="Quand une entreprise s'inscrit ou qu'un partenaire est analysé, Sentinelle interroge les registres publics. Si un registre ne répond pas, nous l'indiquons : nous n'inventons jamais de résultat."
        />
        <dl className="mt-10 divide-y divide-slate-200 border-y border-slate-200">
          {SOURCES.map((s) => (
            <div key={s.name} className="grid gap-1 py-4 sm:grid-cols-[18rem_1fr] sm:gap-6">
              <dt className="font-semibold text-slate-900">{s.name}</dt>
              <dd className="leading-relaxed text-slate-700">{s.use}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-6 max-w-[68ch]">
          <p className="leading-relaxed text-slate-700">
            Une entreprise prouve qu&apos;un nom de domaine lui appartient, et l&apos;âge d&apos;un domaine se lit au
            registre public.
          </p>
          <TechDetails>
            Preuve par un enregistrement DNS ajouté au domaine ; âge du domaine lu dans le registre RDAP.
          </TechDetails>
        </div>
      </Section>

      <Section id="en-construction" tone="sky" labelledBy="construction-titre">
        <SectionTitle
          id="construction-titre"
          title="En construction"
          lead="Trois preuves demandent un prestataire agréé. Leur branchement est prêt dans le code ; tant que le contrat n'est pas signé, la version réelle ne les propose pas."
        />
        <ul className="mt-10 grid gap-5 md:grid-cols-3">
          {NOT_YET.map((n) => (
            <li key={n.t} className="rounded-2xl border border-brand-100 bg-white p-6">
              <StatusBadge status="building" />
              <h3 className="mt-3 text-balance text-lg font-semibold text-slate-900">{n.t}</h3>
              <p className="mt-2 leading-relaxed text-slate-700">{n.d}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="documents" tone="night" labelledBy="documents-titre">
        <SectionTitle id="documents-titre" dark title="Les textes qui nous engagent" />
        <p className="mt-4 max-w-[60ch] text-lg leading-relaxed text-brand-100">
          Données traitées, durées de conservation et vos droits : lisez la{" "}
          <Link href="/confidentialite" className={linkOnNight}>politique de confidentialité</Link>. Éditeur et
          hébergeurs : voyez les <Link href="/mentions-legales" className={linkOnNight}>mentions légales</Link>.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <HoverLink href="/signup" variant="light">Créer l&apos;espace de mon entreprise</HoverLink>
          <Link
            href="/partenaires-reseau"
            className="inline-flex min-h-12 items-center rounded-full border border-white/40 px-6 text-[15px] font-semibold text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            Je suis banque, cabinet ou assureur
          </Link>
        </div>
      </Section>

      <NextSteps
        items={[
          { href: "/confidentialite", title: "Confidentialité", text: "Les données traitées, leur durée de conservation et vos droits." },
          { href: "/comment-ca-marche", title: "Comment ça marche", text: "Comment Sentinelle juge une situation et vous prévient avant de payer." },
          { href: "/questions", title: "Questions fréquentes", text: "Les réponses courtes aux questions des dirigeants." },
        ]}
      />
    </SiteShell>
  );
}
