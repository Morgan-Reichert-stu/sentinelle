import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { SceneConfidentialite } from "@/components/illustrations/scenes";
import { SiteShell, PageHero } from "@/components/site/site-shell";
import { InPageToc, InShort, NextSteps, Section } from "@/components/site/kit";
import { ExternalLink, LegalSection, ToComplete, legalLink } from "@/app/conditions/legal-ui";

export const metadata: Metadata = {
  title: "Politique de confidentialité",
  description: "Données traitées par Sentinelle, pour qui, pourquoi, combien de temps, prestataires, cookies et droits RGPD, y compris pour les personnes qui ne sont pas utilisatrices.",
  robots: { index: true, follow: true },
};

/**
 * POLITIQUE DE CONFIDENTIALITÉ (publique).
 * Règles : ne décrire que ce qui existe ; une durée non appliquée automatiquement est marquée comme telle ;
 * un prestataire n'est cité que s'il est réellement utilisé (pas d'IA externe en ligne aujourd'hui) ;
 * les informations que seule l'équipe peut fournir sont signalées par <ToComplete>.
 * Texte préparé par l'équipe produit : il n'a pas été relu par un avocat ni par un délégué à la protection des données.
 */

const TOC = [
  { href: "#responsable", label: "Responsable et contact" },
  { href: "#roles", label: "Deux rôles" },
  { href: "#donnees", label: "Données des utilisateurs" },
  { href: "#non-utilisateurs", label: "Personnes non utilisatrices" },
  { href: "#finalites", label: "Finalités et bases légales" },
  { href: "#score", label: "Score et décisions" },
  { href: "#menaces", label: "Base de menaces" },
  { href: "#lettre", label: "Lettre mensuelle" },
  { href: "#destinataires", label: "Destinataires et prestataires" },
  { href: "#conservation", label: "Durées de conservation" },
  { href: "#cookies", label: "Cookies" },
  { href: "#droits", label: "Vos droits" },
  { href: "#demo", label: "Instance de démonstration" },
];

const DATA: { title: string; items: string }[] = [
  { title: "Votre compte", items: "prénom, nom, fonction, adresse mail professionnelle, téléphone de confiance, appareils connectés." },
  { title: "Votre entreprise", items: "SIREN, raison sociale, adresse, noms de domaine, IBAN déclarés et vérifiés." },
  {
    title: "Votre droit d'inscrire l'entreprise",
    items:
      "attestation sur l'honneur (date), résultat de la comparaison au Registre national des entreprises, indices de l'inscription (âge du domaine de l'adresse mail, par exemple).",
  },
  {
    title: "Vos partenaires et vos analyses",
    items:
      "fiches des partenaires et de leurs interlocuteurs, éléments soumis à l'analyse (mails, IBAN et montants des paiements, factures reçues), alertes et raisons de chaque alerte.",
  },
  { title: "Vos accords", items: "acceptation des conditions d'utilisation et accord donné à un partenaire, avec la version du texte et la date." },
  { title: "Journal d'audit", items: "qui a fait quelle action sensible, quand et sur quel objet." },
  { title: "Appareils connectés", items: "empreinte d'un cookie aléatoire et réseau tronqué. L'adresse IP complète n'est pas conservée." },
  { title: "Limites d'usage", items: "compteurs de tentatives, pour freiner les robots et les attaques." },
];

const PURPOSES: { what: string; basis: string }[] = [
  { what: "Créer et sécuriser votre compte (connexion, appareils, double authentification, journal)", basis: "exécution du contrat ; intérêt légitime à sécuriser le service" },
  { what: "Vérifier l'entreprise et le droit de l'inscrire (registres publics, dirigeants)", basis: "exécution du contrat ; intérêt légitime à empêcher les usurpations" },
  { what: "Analyser les mails, IBAN et factures que vous nous soumettez", basis: "pour votre compte, sur vos instructions (nous sommes sous-traitant)" },
  { what: "Base de menaces partagée et alertes entre membres", basis: "intérêt légitime à prévenir la fraude ; voir la section dédiée" },
  { what: "Accès d'un partenaire à vos indicateurs", basis: "votre accord, distinct des conditions, révocable" },
  { what: "Lettre mensuelle", basis: "votre consentement, confirmé par un lien reçu par mail" },
  { what: "Traiter les contestations et les demandes d'exercice de droits", basis: "obligation légale" },
];

type Retention = { what: string; how: ReactNode; applied: boolean };
const RETENTION: Retention[] = [
  { what: "Limites d'usage", how: "1 jour", applied: true },
  { what: "Lien de confirmation (lettre, contestation)", how: "48 heures, puis inutilisable", applied: true },
  { what: "Demandes jamais confirmées (lettre, contestation)", how: "supprimées après 30 jours", applied: true },
  { what: "Codes à usage unique de l'inscription", how: "supprimés 30 jours après leur expiration", applied: true },
  { what: "Compte et données de l'entreprise", how: "durée du contrat, puis suppression sous 30 jours", applied: false },
  { what: "Mails et métadonnées analysés", how: "13 mois", applied: true },
  { what: "Enquêtes et alertes", how: "3 ans (une alerte encore ouverte est gardée)", applied: true },
  { what: "Journal d'audit, appareils déconnectés", how: "12 mois", applied: true },
  { what: "Inscriptions dans la base de menaces", how: "24 mois sans nouveau signalement (sauf contestation en cours)", applied: true },
  { what: "Contestations et décisions", how: "5 ans après la décision", applied: true },
  { what: "Lettre : abonnés", how: "tant que l'abonnement est actif ; adresse désinscrite gardée 3 ans, seulement pour ne plus vous écrire", applied: true },
  { what: "Preuves d'acceptation (conditions, accords)", how: "durée du contrat, puis 5 ans après la fermeture du compte", applied: true },
];

const COOKIES: { name: string; purpose: string; duration: string }[] = [
  { name: "sb-…-auth-token", purpose: "Vous garder connecté de façon sécurisée (session Supabase).", duration: "Le temps de la session de connexion." },
  { name: "stl_device", purpose: "Reconnaître votre appareil pour vous alerter d'une connexion depuis un nouvel appareil et permettre de le déconnecter. Aucun autre usage.", duration: "400 jours aujourd'hui. C'est plus que les 13 mois recommandés par la CNIL : cette durée sera ramenée à 13 mois." },
  { name: "sentinelle_demo", purpose: "Démonstration seulement : retenir si Sentinelle est activé dans le bureau simulé.", duration: "Session de démonstration." },
  { name: "Stockage local du navigateur", purpose: "Retenir que vous avez lu le bandeau d'information, et garder le brouillon d'inscription dans l'onglet (jamais le code reçu).", duration: "Jusqu'à effacement par le navigateur ; le brouillon disparaît à la fermeture de l'onglet." },
];

export default function ConfidentialitePage() {
  return (
    <SiteShell>
      <PageHero
        title="Politique de confidentialité"
        lead="Les données que Sentinelle traite, pour qui, pourquoi, combien de temps, et comment exercer vos droits, que vous soyez utilisateur ou non."
        updated="7 décembre 2026"
        art={<SceneConfidentialite className="h-auto w-full max-w-md lg:w-[30rem] lg:max-w-none" />}
      />

      <Section tone="white" className="[&>div]:pb-0">
        <InShort
          items={[
            <>Pas de publicité, pas de revente, pas de traceur publicitaire : seulement les cookies nécessaires.</>,
            <>Un partenaire que vous acceptez ne voit que des indicateurs, jamais vos mails, IBAN ni montants.</>,
            <>Vous n&apos;êtes pas utilisateur et vous êtes concerné ? Vous pouvez agir sans compte.</>,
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
            Cette page applique le Règlement général sur la protection des données (RGPD) et la loi Informatique et
            Libertés.
          </p>

          <LegalSection id="responsable" title="Responsable du traitement et contact">
            <p>
              Le responsable du traitement est l&apos;éditeur du service, identifié dans
              les <Link href="/mentions-legales" className={legalLink}>mentions légales</Link> : <ToComplete>dénomination et adresse de l&apos;éditeur</ToComplete>.
            </p>
            <p>Contact pour vos données : <ToComplete>adresse e-mail dédiée, lue par une personne nommée</ToComplete>.</p>
            <p>
              Aucun délégué à la protection des données n&apos;est désigné à ce stade : <ToComplete>référent RGPD interne</ToComplete>.
            </p>
          </LegalSection>

          <LegalSection id="roles" title="Deux rôles différents">
            <ul className="list-disc space-y-2 pl-5">
              <li>
                <span className="font-medium text-slate-900">Responsable du traitement</span> pour votre compte, la
                sécurité, la vérification des entreprises, l&apos;annuaire, la base de menaces, la lettre et les
                contestations : nous décidons pourquoi et comment ces données sont traitées.
              </li>
              <li>
                <span className="font-medium text-slate-900">Sous-traitant</span> pour les mails, IBAN, factures et fiches
                de partenaires que votre entreprise soumet à l&apos;analyse : nous les traitons pour son compte, sur ses
                instructions. Votre entreprise reste responsable de ces données, et de l&apos;information de ses salariés.
                Un accord de sous-traitance précisera ces engagements : <ToComplete>accord de sous-traitance, en préparation</ToComplete>.
              </li>
            </ul>
          </LegalSection>

          <LegalSection id="donnees" title="Données des utilisateurs">
            <ul className="space-y-3">
              {DATA.map((d) => (
                <li key={d.title}>
                  <span className="font-medium text-slate-900">{d.title} :</span> {d.items}
                </li>
              ))}
            </ul>
          </LegalSection>

          <LegalSection id="non-utilisateurs" title="Personnes qui ne sont pas utilisatrices">
            <p>Sentinelle traite aussi des données de personnes qui n&apos;ont pas de compte :</p>
            <ul className="list-disc space-y-2 pl-5">
              <li>
                <span className="font-medium text-slate-900">Interlocuteurs de nos clients</span> (expéditeurs de mails,
                contacts des fournisseurs, émetteurs de factures) : nom, adresse mail, numéro, IBAN, tels qu&apos;ils
                figurent dans les éléments analysés. Source : l&apos;entreprise cliente.
              </li>
              <li>
                <span className="font-medium text-slate-900">Dirigeants d&apos;entreprise</span> : pour vérifier qui inscrit
                une entreprise, le nom déclaré est comparé en direct à la liste publique des dirigeants (Registre national
                des entreprises). Cette liste n&apos;est pas conservée. Seuls le résultat de la comparaison et, pour le
                dirigeant qui s&apos;inscrit lui-même, son nom et sa qualité sont gardés.
              </li>
              <li>
                <span className="font-medium text-slate-900">Dirigeant désigné par un mandataire</span> : son nom et son
                adresse mail sont saisis par la personne qui inscrit l&apos;entreprise. Un mail lui est envoyé pour valider
                ou refuser la demande.
              </li>
              <li>
                <span className="font-medium text-slate-900">Personnes visées par un signalement</span> : voir la section
                base de menaces.
              </li>
              <li>
                <span className="font-medium text-slate-900">Annuaire des entreprises</span> : il ne contient que des
                personnes morales, issues de la base Sirene, et aucun dirigeant.
              </li>
            </ul>
            <p>
              Vous pouvez vous opposer, demander l&apos;accès ou l&apos;effacement sans créer de compte : écrivez au contact
              ci-dessus, ou, pour un signalement, utilisez la <Link href="/confidentialite/contestation" className={legalLink}>page de contestation</Link>.
            </p>
          </LegalSection>

          <LegalSection id="finalites" title="Finalités et bases légales">
            <dl className="divide-y divide-slate-200 rounded-xl border border-slate-200">
              {PURPOSES.map((p) => (
                <div key={p.what} className="px-4 py-3">
                  <dt className="font-medium text-slate-900">{p.what}</dt>
                  <dd className="mt-0.5 text-slate-700">Base légale : {p.basis}.</dd>
                </div>
              ))}
            </dl>
            <p>
              Pour vérifier une entreprise, nous interrogeons des sources publiques : API Recherche d&apos;entreprises et
              base Sirene (SIREN), Registre national des entreprises (SIREN), BODACC (SIREN), VIES (numéro de TVA), Base
              Adresse Nationale (adresse saisie), RDAP (nom de domaine). Nous leur envoyons seulement la donnée indiquée
              entre parenthèses.
            </p>
            <p>
              Pour prévenir une fraude qui vise plusieurs clients, un IBAN, un SIREN ou un domaine signalé est comparé aux
              fiches de partenaires des autres clients. Seuls les clients qui ont l&apos;entreprise visée dans leurs partenaires
              sont prévenus, sans savoir qui a signalé.
            </p>
          </LegalSection>

          <LegalSection id="score" title="Score et décisions">
            <p>
              Chaque analyse donne un score de risque, calculé par des règles fixes et publiées dans l&apos;application
              (Réglages, Règles) : nouvel IBAN, domaine récent, demande urgente pendant une absence, signalements du
              réseau… Le score déclenche une alerte, jamais une décision. Sentinelle ne bloque rien : une personne
              décide toujours.
            </p>
            <p>
              Aucun modèle d&apos;intelligence artificielle externe n&apos;est appelé aujourd&apos;hui sur le service en
              ligne : les explications sont produites par des règles. Avant toute activation, cette page sera mise à jour.
            </p>
          </LegalSection>

          <LegalSection id="menaces" title="Base de menaces partagée">
            <p>
              Les membres peuvent signaler une adresse mail, un domaine, un IBAN, un numéro ou un lien. La valeur est
              enregistrée sous forme d&apos;empreinte, jamais en clair. Ce n&apos;est pas une donnée anonyme : une empreinte
              peut se rapporter à une personne. Il n&apos;existe aucune liste publique, et l&apos;entreprise qui signale
              n&apos;est jamais révélée. On ne peut que demander si une valeur précise est connue.
            </p>
            <p>
              Un statut « signalé » ou « confirmé » reflète les déclarations des membres, pas une décision d&apos;une
              autorité.
            </p>
            <p>
              Vous pensez être signalé à tort ? <Link href="/confidentialite/contestation" className={legalLink}>Contestez sans compte</Link>.
              Vous confirmez votre demande par mail, puis vous recevez un accusé de réception avec la date limite de
              réponse (un mois au plus). Quand notre équipe met la demande en examen, l&apos;inscription est suspendue :
              elle ne déclenche plus d&apos;alerte. Vous recevez la décision motivée par mail. Nous gardons votre nom,
              votre adresse et votre demande pour la traiter, pas la valeur contestée en clair.
            </p>
          </LegalSection>

          <LegalSection id="lettre" title="Lettre mensuelle « Le mois de la fraude »">
            <ul className="list-disc space-y-2 pl-5">
              <li>Donnée : votre adresse mail, rattachée à votre entreprise si vous êtes connecté.</li>
              <li>
                Base : votre consentement. Vous le confirmez par un lien reçu par mail. Nous gardons la date de la demande,
                la date de confirmation et la version du texte affiché : c&apos;est la preuve de votre accord.
              </li>
              <li>Usage : uniquement cette lettre. Ni vendue, ni prêtée.</li>
              <li>Retrait : lien de désinscription dans chaque numéro, ou écrivez au contact ci-dessus.</li>
              <li>L&apos;envoi mensuel n&apos;est pas encore en service.</li>
            </ul>
          </LegalSection>

          <LegalSection id="destinataires" title="Destinataires et prestataires">
            <p>
              Les données d&apos;une entreprise ne sont visibles que par ses membres. Un partenaire (cabinet, assureur,
              banque) que vous avez accepté ne voit que des indicateurs agrégés, jamais vos mails, IBAN ni montants.
            </p>
            <ul className="list-disc space-y-2 pl-5">
              <li>
                Exécution du site et du code serveur : Vercel Inc. (États-Unis). Toutes les requêtes passent par ses
                serveurs. Encadrement du transfert : <ToComplete>garantie retenue et région des serveurs</ToComplete>.
              </li>
              <li>
                Base de données et authentification : Supabase. Région annoncée : Union européenne (Francfort) <ToComplete>région à confirmer pour chaque projet</ToComplete>.
                Supabase Inc. est une société américaine.
              </li>
              <li>Mails transactionnels (codes, alertes de sécurité, confirmations) : Brevo (France).</li>
              <li>
                Contrôle anti-robot sur la connexion, l&apos;inscription et certains formulaires publics : Cloudflare
                Turnstile (Cloudflare Inc., États-Unis), quand il est activé. Cloudflare reçoit votre adresse IP et des
                informations techniques du navigateur, pour ce seul contrôle.
              </li>
            </ul>
          </LegalSection>

          <LegalSection id="conservation" title="Durées de conservation">
            <p>
              Les durées marquées « appliquée automatiquement » sont supprimées chaque nuit par une tâche planifiée. Les
              autres sont nos engagements : leur suppression automatique est en cours de développement, et elles restent{" "}
              <ToComplete>à valider</ToComplete>.
            </p>
            <dl className="divide-y divide-slate-200 rounded-xl border border-slate-200">
              {RETENTION.map((r) => (
                <div key={r.what} className="grid gap-1 px-4 py-3 sm:grid-cols-[1fr_1fr]">
                  <dt className="font-medium text-slate-900">{r.what}</dt>
                  <dd>
                    {r.how}
                    <span className={r.applied ? "mt-0.5 block text-sm text-emerald-800" : "mt-0.5 block text-sm text-slate-600"}>
                      {r.applied ? "Appliquée automatiquement" : "Suppression automatique pas encore en service"}
                    </span>
                  </dd>
                </div>
              ))}
            </dl>
          </LegalSection>

          <LegalSection id="cookies" title="Cookies">
            <p>
              Sentinelle n&apos;utilise que des cookies nécessaires à son fonctionnement. Aucun cookie de mesure
              d&apos;audience ni publicitaire n&apos;est déposé. Ces cookies ne demandent pas de consentement (article 82 de
              la loi Informatique et Libertés). Un bandeau vous en informe une fois, sans rien à accepter ni à refuser.
            </p>
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full min-w-[32rem] text-left text-sm">
                <caption className="sr-only">Cookies et stockages utilisés</caption>
                <thead className="bg-slate-50 text-slate-900">
                  <tr>
                    <th scope="col" className="px-3 py-2 font-semibold">Nom</th>
                    <th scope="col" className="px-3 py-2 font-semibold">À quoi il sert</th>
                    <th scope="col" className="px-3 py-2 font-semibold">Durée</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {COOKIES.map((c) => (
                    <tr key={c.name} className="align-top">
                      <th scope="row" className="px-3 py-2 font-mono text-[13px] font-normal text-slate-900">{c.name}</th>
                      <td className="px-3 py-2">{c.purpose}</td>
                      <td className="px-3 py-2">{c.duration}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p>
              Quand le contrôle anti-robot est affiché, Cloudflare peut déposer ses propres éléments techniques, pour ce
              seul contrôle.
            </p>
          </LegalSection>

          <LegalSection id="droits" title="Vos droits">
            <p>
              Vous disposez d&apos;un droit d&apos;accès, de rectification, d&apos;effacement, de limitation, d&apos;opposition
              et de portabilité. Vous pouvez retirer à tout moment un accord donné (partenaire, lettre), sans effet sur ce
              qui a été fait avant. Écrivez au contact indiqué plus haut. Nous répondons sous un mois au plus.
            </p>
            <p>
              Si vous estimez que vos droits ne sont pas respectés, vous pouvez adresser une réclamation à la CNIL
              (<ExternalLink href="https://www.cnil.fr/fr/plaintes">cnil.fr</ExternalLink>).
            </p>
          </LegalSection>

          <LegalSection id="demo" title="Instance de démonstration">
            <p>
              L&apos;instance de démonstration ne contient que des données fictives et certaines vérifications y sont
              simulées. N&apos;y saisissez pas de vraies informations personnelles ou bancaires.
            </p>
          </LegalSection>

          <p className="mt-12 border-t border-slate-200 pt-6 text-sm text-slate-600">
            Voir aussi les <Link href="/conditions" className={legalLink}>conditions d&apos;utilisation</Link>, les{" "}
            <Link href="/mentions-legales" className={legalLink}>mentions légales</Link> et
            la <Link href="/accessibilite" className={legalLink}>déclaration d&apos;accessibilité</Link>.
          </p>
        </article>
      </div>

      <NextSteps
        items={[
          { href: "/confidentialite/contestation", title: "Contester un signalement", text: "Sans compte : demander l'examen ou le retrait d'une inscription." },
          { href: "/conditions", title: "Conditions d'utilisation", text: "Ce que fait le service, ce qu'il ne fait pas, les règles de signalement." },
          { href: "/securite", title: "Sécurité et données", text: "Comment vos comptes sont protégés, ce qui est réel et ce qui est simulé." },
        ]}
      />
    </SiteShell>
  );
}
