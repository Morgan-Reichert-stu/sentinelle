import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { Laptop, Smartphone } from "lucide-react";
import { SiteShell, PageHero } from "@/components/site/site-shell";
import { HoverLink } from "@/components/site/hover-link";

export const metadata: Metadata = {
  title: "Sécurité et données | Sentinelle",
  description:
    "Comment Sentinelle protège les comptes, cloisonne les données de chaque entreprise, où sont stockées les données et ce qu'il reste à faire avant la production.",
};

/**
 * PAGE PUBLIQUE « Sécurité et données » (/securite).
 * Lecteurs : dirigeant de TPE (que deviennent mes données ?) et responsable sécurité d'une banque partenaire (preuves).
 * Contenu tiré de docs/SECURITE-COMPTES.md et docs/DATABASE.md : rien n'est affirmé qui ne soit dans le code.
 * Une seule audace : l'illustration de la validation par code à 2 chiffres. Le reste : titres à gauche, texte à droite.
 */

const linkClass = "font-medium text-brand-700 underline underline-offset-2 hover:text-brand-900";

/** Section en deux colonnes : titre à gauche (collant sur grand écran), contenu à droite. */
function Block({ id, title, intro, children }: { id: string; title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="border-t border-slate-200 py-14 sm:py-16">
      <div className="mx-auto grid max-w-6xl gap-8 px-6 lg:grid-cols-[17rem_1fr] lg:gap-16">
        <div>
          <h2 id={id} className="text-balance text-2xl font-semibold tracking-tight text-slate-900 lg:sticky lg:top-24">
            {title}
          </h2>
        </div>
        <div className="max-w-[68ch]">
          {intro && <p className="text-lg leading-relaxed text-slate-700">{intro}</p>}
          <div className={intro ? "mt-8" : ""}>{children}</div>
        </div>
      </div>
    </section>
  );
}

const ACCESS: { t: string; d: ReactNode }[] = [
  {
    t: "Un code sur l'adresse professionnelle",
    d: "Pour se connecter, on reçoit un code à 6 chiffres, valable 10 minutes, sur son adresse de travail. Les messageries personnelles (Gmail, Outlook.com, Orange, Free…) sont refusées, à l'inscription comme à la connexion. Le message d'erreur ne dit jamais si un compte existe.",
  },
  {
    t: "La double authentification",
    d: "Chacun peut l'activer avec une application d'authentification (TOTP). Elle est alors demandée à chaque connexion. Pour les dirigeants, administrateurs, responsables et comptables, elle est obligatoire avant toute action bancaire.",
  },
  {
    t: "Les appareils connectés",
    d: "Chaque nouvel appareil déclenche un mail « Nouvelle connexion ». Depuis Réglages, vous déconnectez un appareil précis, ou tous d'un coup.",
  },
  {
    t: "La validation sur le téléphone",
    d: "Publier un RIB, déclarer un IBAN ou créer une clé d'API se confirme sur votre téléphone de confiance, associé par QR code. Un simple « Accepter » ne suffit pas : il faut taper le code affiché à l'écran.",
  },
];

const VISIBILITY: { t: string; d: ReactNode }[] = [
  {
    t: "Chaque entreprise chez elle",
    d: "La base de données refuse à une entreprise de lire les données d'une autre (sécurité au niveau des lignes, ou RLS, sur chaque table). Les rôles sont vérifiés trois fois : l'écran masque, le serveur refuse, la base refuse.",
  },
  {
    t: "Vos partenaires ne voient que des indicateurs",
    d: "Un cabinet, un assureur ou une banque que vous avez accepté voit votre niveau de certification, votre score de résilience et le nombre d'alertes par gravité. Jamais vos mails, vos IBAN ni vos montants. Vous retirez cet accès quand vous voulez.",
  },
  {
    t: "La base de menaces n'est pas une liste",
    d: "Les adresses, domaines, IBAN et numéros signalés sont stockés sous forme d'empreinte, jamais en clair. On peut seulement demander si une valeur précise est connue. Personne ne sait qui a signalé. Une seule entreprise ne suffit pas à faire confirmer un signalement, et toute personne signalée peut contester.",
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
  { who: "Cloudflare Turnstile", what: "Protection contre les robots", where: "Quand elle est activée" },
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

/** Illustration : l'ordinateur affiche un code à 2 chiffres, la personne le tape sur son téléphone. */
function NumberMatching() {
  return (
    <figure className="mt-10 rounded-2xl bg-brand-900 p-6 text-white sm:p-8">
      <div aria-hidden="true" className="grid items-center gap-6 sm:grid-cols-[1fr_auto_1fr]">
        <div className="rounded-xl bg-white/5 p-5 ring-1 ring-white/15">
          <div className="flex items-center gap-2 text-sm text-brand-100">
            <Laptop className="h-4 w-4" />
            <span>Sur l&apos;ordinateur</span>
          </div>
          <p className="mt-4 text-sm text-brand-100">Publier le RIB certifié. Tapez ce code sur votre téléphone :</p>
          <p className="mt-2 font-mono text-6xl font-semibold tracking-[0.2em] text-white">47</p>
        </div>
        <div className="hidden h-px w-10 bg-white/30 sm:block" />
        <div className="mx-auto w-full max-w-[15rem] rounded-[1.75rem] bg-white p-5 text-slate-900 shadow-lg">
          <div className="flex items-center gap-2 text-sm text-slate-500">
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
          <div className="mt-4 flex gap-2 text-xs font-semibold">
            <span className="rounded-full bg-brand-700 px-3 py-1.5 text-white">Valider</span>
            <span className="rounded-full px-3 py-1.5 text-slate-600 ring-1 ring-slate-300">Ce n&apos;est pas moi</span>
          </div>
        </div>
      </div>
      <figcaption className="mt-6 max-w-[60ch] text-sm leading-relaxed text-brand-100">
        Le code vit 2 minutes, accepte 3 essais et ne sert qu&apos;une fois. Il est lié à la valeur validée : un autre IBAN
        exigerait un autre code. « Ce n&apos;est pas moi » refuse l&apos;action et l&apos;inscrit au journal d&apos;audit.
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
      />

      <Block
        id="acces"
        title="Qui peut entrer dans votre espace"
        intro="Un mot de passe volé ne suffit pas. Chaque étape ajoute une preuve que c'est bien vous."
      >
        <ol className="space-y-7">
          {ACCESS.map((a, i) => (
            <li key={a.t} className="grid grid-cols-[2rem_1fr] gap-x-3">
              <span aria-hidden="true" className="font-mono text-sm font-semibold leading-7 text-brand-700">{i + 1}.</span>
              <div>
                <h3 className="text-balance text-lg font-semibold text-slate-900">{a.t}</h3>
                <p className="mt-1.5 leading-relaxed">{a.d}</p>
              </div>
            </li>
          ))}
        </ol>
        <NumberMatching />
        <p className="mt-8 leading-relaxed">
          Contre les robots, la connexion, l&apos;inscription et les recherches publiques ont des limites d&apos;usage par
          adresse IP et par compte visé, enregistrées en base. Un CAPTCHA (Cloudflare Turnstile) s&apos;ajoute quand il est
          activé.
        </p>
      </Block>

      <Block id="cloisonnement" title="Ce que chacun peut voir">
        <dl className="space-y-8">
          {VISIBILITY.map((v) => (
            <div key={v.t}>
              <dt className="text-balance text-lg font-semibold text-slate-900">{v.t}</dt>
              <dd className="mt-1.5 leading-relaxed">{v.d}</dd>
            </div>
          ))}
        </dl>
      </Block>

      <Block
        id="donnees"
        title="Ce que nous gardons, et où"
        intro="Nous gardons ce qui sert à juger une situation, rien de plus. Les données servent à prévenir la fraude : pas de publicité, pas de revente."
      >
        <ul className="list-disc space-y-2 pl-5 leading-relaxed marker:text-brand-700">
          <li>L&apos;annuaire ne contient que des personnes morales, sans aucun nom de dirigeant.</li>
          <li>Un appareil est reconnu par une empreinte, avec un réseau tronqué (/24) : on reconnaît le réseau, jamais la personne.</li>
          <li>Les clés d&apos;API et les liens d&apos;invitation sont stockés sous forme d&apos;empreinte. La clé complète ne s&apos;affiche qu&apos;une fois.</li>
          <li>Le dirigeant est comparé en direct au registre : seul le résultat est gardé.</li>
        </ul>

        <h3 className="mt-10 text-lg font-semibold text-slate-900">Nos prestataires</h3>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-[15px]">
            <caption className="sr-only">Prestataires techniques et lieu de traitement</caption>
            <thead className="border-b border-slate-300 text-sm text-slate-500">
              <tr>
                <th scope="col" className="py-2 pr-4 font-medium">Prestataire</th>
                <th scope="col" className="py-2 pr-4 font-medium">Rôle</th>
                <th scope="col" className="py-2 font-medium">Lieu</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {HOSTING.map((h) => (
                <tr key={h.who}>
                  <th scope="row" className="py-3 pr-4 font-semibold text-slate-900">{h.who}</th>
                  <td className="py-3 pr-4">{h.what}</td>
                  <td className="py-3">{h.where}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Block>

      <Block
        id="sources"
        title="Vérifié aux sources officielles"
        intro="Quand une entreprise s'inscrit ou qu'un partenaire est analysé, Sentinelle interroge les registres publics. Si un registre ne répond pas, nous l'indiquons : nous n'inventons jamais de résultat."
      >
        <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-[max-content_1fr]">
          {SOURCES.map((s) => (
            <div key={s.name} className="contents">
              <dt className="font-semibold text-slate-900">{s.name}</dt>
              <dd className="-mt-3 sm:mt-0">{s.use}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-6 leading-relaxed">
          Le domaine d&apos;une entreprise se prouve par un enregistrement DNS, et l&apos;âge d&apos;un domaine se lit dans
          le registre RDAP.
        </p>
      </Block>

      <Block
        id="en-construction"
        title="En construction"
        intro="Trois preuves demandent un prestataire agréé. Leur branchement est prêt dans le code ; tant que le contrat n'est pas signé, la version réelle ne les propose pas."
      >
        <dl className="divide-y divide-slate-200 border-y border-slate-200">
          {NOT_YET.map((n) => (
            <div key={n.t} className="grid gap-1 py-4 sm:grid-cols-[16rem_1fr] sm:gap-6">
              <dt className="font-semibold text-slate-900">{n.t}</dt>
              <dd className="leading-relaxed">{n.d}</dd>
            </div>
          ))}
        </dl>
      </Block>

      <section aria-labelledby="documents" className="border-t border-slate-200 bg-slate-50 py-14">
        <div className="mx-auto max-w-6xl px-6">
          <h2 id="documents" className="text-balance text-2xl font-semibold tracking-tight text-slate-900">
            Les textes qui nous engagent
          </h2>
          <p className="mt-3 max-w-[60ch] leading-relaxed">
            Données traitées, durées de conservation et vos droits : lisez la{" "}
            <Link href="/confidentialite" className={linkClass}>politique de confidentialité</Link>. Éditeur et
            hébergeurs : voyez les <Link href="/mentions-legales" className={linkClass}>mentions légales</Link>.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <HoverLink href="/signup">Créer l&apos;espace de mon entreprise</HoverLink>
            <HoverLink href="/partenaires-reseau" variant="light" className="border-slate-300">
              Je suis banque, cabinet ou assureur
            </HoverLink>
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
