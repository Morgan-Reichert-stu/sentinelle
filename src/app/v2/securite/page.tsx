import type { Metadata } from "next";
import Link from "next/link";
import { Shell } from "@/components/v2/shell";
import { Band, Button, Container, H2, InShort, NextLinks, PageHead, Sign, Status } from "@/components/v2/kit";

export const metadata: Metadata = {
  title: "Sécurité et données (V2)",
  description: "Les quatre protections de votre espace Sentinelle, le cloisonnement des données de chaque entreprise, nos prestataires et ce qui est encore en construction.",
};

/** SÉCURITÉ ET DONNÉES (V2). Contenu repris de /securite (docs/SECURITE-COMPTES.md, docs/DATABASE.md) : rien qui ne soit dans le code. */
const LAYERS: { t: string; d: string; tech?: string }[] = [
  { t: "Un code sur l'adresse professionnelle", d: "Pour vous connecter, vous recevez un code à 6 chiffres, valable 10 minutes, sur votre adresse de travail. Les messageries personnelles sont refusées. Le message d'erreur ne dit jamais si un compte existe." },
  { t: "La double authentification", d: "Activée avec une application d'authentification, elle est demandée à chaque connexion. Pour les dirigeants, administrateurs, responsables et comptables, elle est obligatoire avant toute action bancaire.", tech: "Codes à usage unique basés sur le temps (TOTP, RFC 6238). Un administrateur peut la réinitialiser depuis la gestion de l'équipe." },
  { t: "L'appareil reconnu", d: "Chaque nouvel appareil déclenche un mail « Nouvelle connexion ». Depuis Réglages, vous déconnectez un appareil précis, ou tous d'un coup.", tech: "L'appareil est reconnu par une empreinte, avec un réseau tronqué (/24) : on reconnaît le réseau, jamais la personne." },
  { t: "La validation sur le téléphone", d: "Publier un RIB, déclarer un IBAN ou créer une clé d'API se confirme sur votre téléphone de confiance, associé par QR code. Un simple « Accepter » ne suffit pas : il faut taper le code affiché à l'écran." },
];

const VISIBILITY: { t: string; d: string; tech?: string }[] = [
  { t: "Chaque entreprise chez elle", d: "Une entreprise ne lit jamais les données d'une autre. L'écran ne fait pas que les cacher : la base de données elle-même refuse.", tech: "Sécurité au niveau des lignes (Row Level Security, RLS) sur chaque table. Les rôles sont vérifiés trois fois : l'écran masque, le serveur refuse, la base refuse." },
  { t: "Vos partenaires ne voient que des indicateurs", d: "Un cabinet, un assureur ou une banque que vous avez accepté voit votre niveau de certification, votre score de résilience et le nombre d'alertes par gravité. Jamais vos mails, vos IBAN ni vos montants. Vous retirez cet accès quand vous voulez." },
  { t: "La base de menaces n'est pas une liste", d: "On peut seulement demander si une valeur précise est connue : personne ne peut parcourir la base. Personne ne sait qui a signalé. Une seule entreprise ne suffit pas à confirmer un signalement, et toute personne signalée peut contester.", tech: "Adresses, domaines, IBAN et numéros signalés sont stockés sous forme d'empreinte (hachage), jamais en clair." },
  { t: "Un journal de chaque action sensible", d: "Qui a fait quoi, quand et sur quel objet : chaque étape est inscrite au journal d'audit. Les utilisateurs ne peuvent ni le modifier ni l'effacer." },
];

const HOSTING = [
  { who: "Supabase", what: "Base de données et authentification", where: "Union européenne (Francfort)" },
  { who: "Vercel", what: "Hébergement du site et de l'application", where: "Vercel Inc., États-Unis" },
  { who: "Brevo", what: "Mails de connexion et de sécurité", where: "Sendinblue SAS, France" },
  { who: "Cloudflare Turnstile", what: "Protection contre les robots", where: "Seulement quand elle est activée" },
];

const SOURCES = [
  ["Sirene (INSEE)", "l'entreprise existe et elle est active"],
  ["Registre national des entreprises", "la personne qui s'inscrit est bien dirigeante"],
  ["BODACC", "procédure collective, radiation, changement récent"],
  ["VIES", "le numéro de TVA intracommunautaire"],
  ["Base Adresse Nationale", "l'adresse du siège"],
];

const NOT_YET = [
  { t: "Vérification d'identité à distance", d: "Par un prestataire certifié par l'ANSSI, à brancher. L'attestation par le cabinet ou la banque, elle, fonctionne déjà." },
  { t: "Code envoyé par courrier au siège", d: "L'envoi de la lettre par un prestataire reste à brancher." },
  { t: "Titulaire de l'IBAN par connexion bancaire", d: "Via un agrégateur agréé DSP2, à brancher. La comparaison avec la raison sociale est prête, et l'attestation de la banque fonctionne déjà." },
];

function Tech({ children }: { children: string }) {
  return (
    <details className="group mt-3">
      <summary className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-base font-bold text-(--v2-blue) underline decoration-2 underline-offset-4">
        Détail technique <span aria-hidden className="no-underline group-open:rotate-45">+</span>
      </summary>
      <p className="mt-2 rounded-lg bg-(--v2-paper) p-3 text-base text-(--v2-ink-2)">{children}</p>
    </details>
  );
}

export default function V2Security() {
  return (
    <Shell>
      <PageHead
        title="Sécurité et données"
        lead="Sentinelle garde des informations sensibles : vos partenaires, vos IBAN, vos alertes. Voici comment nous les protégeons, où elles sont stockées, et ce qui est encore en construction."
        updated="7 décembre 2026"
      />
      <Band className="py-10 sm:py-12">
        <Container narrow>
          <InShort
            items={[
              "Un mot de passe volé ne suffit pas : quatre protections successives gardent l'entrée de votre espace.",
              "Chaque entreprise ne voit que ses données. Vos partenaires voient des indicateurs, jamais vos mails ni vos IBAN.",
              "Vos données servent à prévenir la fraude : pas de publicité, pas de revente.",
            ]}
          />
        </Container>
      </Band>

      <Band id="acces" tone="white" labelledBy="acces-titre">
        <Container>
          <H2 id="acces-titre" lead="Chaque protection ajoute une preuve que c'est bien vous. Les quatre sont en service.">Qui peut entrer dans votre espace</H2>
          <ol className="mt-10 grid gap-5 md:grid-cols-2">
            {LAYERS.map((a, i) => (
              <li key={a.t} className="rounded-xl border-2 border-(--v2-line) p-6">
                <div className="flex flex-wrap items-center gap-3">
                  <span aria-hidden className="v2-mono grid h-10 w-10 place-items-center rounded-full border-[3px] border-(--v2-ink) text-lg font-bold">{i + 1}</span>
                  <h3 className="text-xl font-extrabold">{a.t}</h3>
                </div>
                <div className="mt-3"><Status ready /></div>
                <p className="mt-3 text-(--v2-ink-2)">{a.d}</p>
                {a.tech && <Tech>{a.tech}</Tech>}
              </li>
            ))}
          </ol>
          <p className="mt-8 max-w-3xl text-(--v2-ink-2)">Contre les robots, la connexion, l&apos;inscription et les recherches publiques limitent le nombre d&apos;essais.</p>
        </Container>
      </Band>

      <Band id="cloisonnement" labelledBy="cloisonnement-titre">
        <Container>
          <H2 id="cloisonnement-titre" lead="Vos données restent les vôtres, y compris face à vos partenaires.">Ce que chacun peut voir</H2>
          <div className="mt-10 grid gap-5 md:grid-cols-2">
            {VISIBILITY.map((v) => (
              <div key={v.t} className="rounded-xl bg-white p-6">
                <h3 className="flex items-center gap-3 text-xl font-extrabold"><Sign kind="safe" className="h-7 w-7" /> {v.t}</h3>
                <p className="mt-3 text-(--v2-ink-2)">{v.d}</p>
                {v.tech && <Tech>{v.tech}</Tech>}
              </div>
            ))}
          </div>
        </Container>
      </Band>

      <Band id="donnees" tone="white" labelledBy="donnees-titre">
        <Container className="grid gap-12 lg:grid-cols-[1fr_1.1fr]">
          <div>
            <H2 id="donnees-titre" lead="Nous gardons ce qui sert à juger une situation, rien de plus. Pas de publicité, pas de revente.">Ce que nous gardons, et où</H2>
            <ul className="mt-6 space-y-3">
              {["L'annuaire ne contient que des entreprises, sans aucun nom de dirigeant.", "Le dirigeant est comparé en direct au registre : seul le résultat est gardé.", "Un appareil est reconnu sans identifier la personne.", "Une clé d'API ne s'affiche qu'une fois, à sa création."].map((t) => (
                <li key={t} className="flex gap-3"><Sign kind="safe" className="mt-1 h-6 w-6" /><span>{t}</span></li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-xl font-extrabold">Nos prestataires</h3>
            <dl className="mt-4 grid gap-3 sm:grid-cols-2">
              {HOSTING.map((h) => (
                <div key={h.who} className="rounded-xl border-2 border-(--v2-line) p-4">
                  <dt className="font-extrabold">{h.who}</dt>
                  <dd className="mt-1 text-base text-(--v2-ink-2)">{h.what}</dd>
                  <dd className="mt-2 text-base font-bold">{h.where}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Container>
      </Band>

      <Band id="sources" labelledBy="sources-titre">
        <Container>
          <H2 id="sources-titre" lead="Quand une entreprise s'inscrit ou qu'un partenaire est analysé, Sentinelle interroge les registres publics. Si un registre ne répond pas, nous l'indiquons : nous n'inventons jamais de résultat.">Vérifié aux sources officielles</H2>
          <dl className="mt-8 divide-y-2 divide-(--v2-line) border-y-2 border-(--v2-line)">
            {SOURCES.map(([n, u]) => (
              <div key={n} className="grid gap-1 py-4 sm:grid-cols-[18rem_1fr]">
                <dt className="font-extrabold">{n}</dt>
                <dd className="text-(--v2-ink-2)">{u}</dd>
              </div>
            ))}
          </dl>
        </Container>
      </Band>

      <Band id="en-construction" tone="white" labelledBy="construction-titre">
        <Container>
          <H2 id="construction-titre" lead="Trois preuves demandent un prestataire agréé. Leur branchement est prêt dans le code ; tant que le contrat n'est pas signé, la version réelle ne les propose pas.">En construction</H2>
          <ul className="mt-10 grid gap-5 md:grid-cols-3">
            {NOT_YET.map((n) => (
              <li key={n.t} className="rounded-xl border-2 border-dashed border-(--v2-line) p-6">
                <Status ready={false} />
                <h3 className="mt-3 text-xl font-extrabold">{n.t}</h3>
                <p className="mt-2 text-(--v2-ink-2)">{n.d}</p>
              </li>
            ))}
          </ul>
        </Container>
      </Band>

      <Band tone="night" labelledBy="documents-titre">
        <Container>
          <H2 id="documents-titre" dark>Les textes qui nous engagent</H2>
          <p className="mt-4 max-w-3xl text-lg text-(--v2-paper)">
            Données traitées, durées de conservation et vos droits&nbsp;: lisez la <Link href="/confidentialite" className="v2-link">politique de confidentialité</Link>. Éditeur et hébergeurs&nbsp;: voyez les <Link href="/mentions-legales" className="v2-link">mentions légales</Link>.
          </p>
          <div className="mt-8"><Button href="/signup" variant="light">Créer l&apos;espace de mon entreprise</Button></div>
        </Container>
      </Band>

      <NextLinks
        items={[
          { href: "/confidentialite", title: "Confidentialité", text: "Les données traitées, leur durée de conservation et vos droits." },
          { href: "/v2/comment-ca-marche", title: "Comment ça marche", text: "Comment Sentinelle juge une situation et vous prévient avant de payer." },
          { href: "/v2/questions", title: "Questions fréquentes", text: "Les réponses courtes aux questions des dirigeants." },
        ]}
      />
    </Shell>
  );
}
