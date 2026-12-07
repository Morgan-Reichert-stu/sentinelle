import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { Shell } from "@/components/v2/shell";
import { Band, Button, Container, InShort, NextLinks, PageHead, Sign, Status } from "@/components/v2/kit";

export const metadata: Metadata = {
  title: "Comment ça marche (V2)",
  description: "De l'inscription à la double vérification : ce que fait Sentinelle quand un mail annonce un changement de RIB, qui est prévenu et quoi faire.",
};

/**
 * COMMENT ÇA MARCHE (V2). Contenu repris de /comment-ca-marche ; barème tiré de src/ai/rules/defaults.ts.
 * Mise en forme : une étape = un bloc numéroté, une idée par paragraphe (lecture en « F » sur écran, NN/g).
 */
const LEVELS = [
  { n: 1, name: "Entreprise identifiée", text: "Le SIREN est vérifié au registre des entreprises." },
  { n: 2, name: "Domaine certifié", text: "L'entreprise prouve qu'elle contrôle l'adresse de son site et de ses mails, en ajoutant une ligne de vérification chez son hébergeur." },
  { n: 3, name: "Coordonnées bancaires certifiées", text: "L'IBAN est prouvé par la banque." },
  { n: 4, name: "Dirigeant vérifié", text: "Le déclarant est le représentant légal inscrit au registre, ou agit avec son accord." },
];

const SIGNALS: { family: string; rows: [string, number][] }[] = [
  { family: "Ce qui est nouveau", rows: [["L'IBAN n'est pas celui que le fournisseur a certifié", 55], ["Le domaine imite celui du fournisseur", 45], ["Le pays de l'IBAN ne correspond pas à celui du fournisseur", 30]] },
  { family: "Ce qui met la pression", rows: [["Le message demande de changer de RIB", 30], ["Le message insiste sur l'urgence", 20]] },
  { family: "Ce qui est en jeu", rows: [["Le montant dépasse largement vos habitudes avec ce fournisseur", 35], ["Le montant dépasse votre seuil de vigilance", 20]] },
];
const THRESHOLDS = [{ name: "Détendu", value: 55 }, { name: "Équilibré", value: 40 }, { name: "Strict", value: 25 }];

const TOC = [
  ["#inscription", "1. L'inscription"],
  ["#certification", "2. La certification"],
  ["#analyse", "3. L'analyse"],
  ["#alerte", "4. L'alerte"],
  ["#confirmation", "5. La confirmation"],
  ["#telephone", "À savoir : le téléphone"],
  ["#deja-paye", "Si l'argent est parti"],
];

function Step({ n, id, title, children, tone = "paper" }: { n?: number; id: string; title: string; children: ReactNode; tone?: "paper" | "white" }) {
  return (
    <section id={id} aria-labelledby={`${id}-t`} className={`scroll-mt-24 border-t-2 border-(--v2-line) py-14 sm:py-16 ${tone === "white" ? "bg-white" : ""}`}>
      <Container className="grid gap-6 lg:grid-cols-[14rem_1fr] lg:gap-12">
        <div>
          {n ? (
            <span aria-hidden className="grid h-16 w-16 place-items-center rounded-full border-4 border-(--v2-ink) bg-white text-3xl font-extrabold">{n}</span>
          ) : (
            <Sign kind="care" className="h-14 w-14" />
          )}
        </div>
        <div className="max-w-3xl space-y-5">
          <h2 id={`${id}-t`} className="text-balance text-[1.8rem] font-extrabold leading-tight sm:text-[2.2rem]">
            {n && <span className="sr-only">Étape {n}&nbsp;: </span>}
            {title}
          </h2>
          {children}
        </div>
      </Container>
    </section>
  );
}

export default function V2HowItWorks() {
  return (
    <Shell>
      <PageHead
        title="Comment ça marche, en pratique"
        lead="Un mail annonce que l'un de vos fournisseurs change de banque. Voici ce que fait Sentinelle, de l'inscription jusqu'au virement."
        updated="7 décembre 2026"
      />
      <Band labelledBy="en-bref" className="py-10 sm:py-12">
        <Container className="grid gap-8 lg:grid-cols-[1fr_18rem]">
          <InShort
            items={[
              <>Chaque entreprise prouve qui elle est&nbsp;: SIREN, domaine, IBAN, dirigeant. Un faux se repère à ce qu&apos;il ne peut pas prouver.</>,
              <>Quand un mail ou une facture semble douteux, Sentinelle vous dit quoi faire et pourquoi. Il ne bloque rien.</>,
              <>En un clic, vous posez la question au vrai fournisseur. Sa réponse protège aussi ses autres clients.</>,
            ]}
          />
          <nav aria-labelledby="sommaire">
            <h2 id="sommaire" className="text-lg font-extrabold">Sur cette page</h2>
            <ul className="mt-2">
              {TOC.map(([href, label]) => (
                <li key={href}><a href={href} className="inline-flex min-h-11 items-center text-base font-bold text-(--v2-blue) underline decoration-2 underline-offset-4">{label}</a></li>
              ))}
            </ul>
          </nav>
        </Container>
      </Band>

      <Step n={1} id="inscription" title="Créer la page de son entreprise" tone="white">
        <p>Tout commence par une identité fiable. Chaque entreprise crée sa page, puis prouve ce qu&apos;elle déclare. Ce sont ces preuves qui permettent ensuite de reconnaître un faux.</p>
        <h3 className="text-xl font-extrabold">Trois preuves dès l&apos;inscription</h3>
        <ul className="space-y-3">
          <li className="flex gap-3"><Sign kind="safe" className="mt-1 h-6 w-6" /><span><strong>L&apos;entreprise existe.</strong> Le SIREN est vérifié au registre. Les annonces légales du BODACC s&apos;affichent ; une entreprise radiée ne peut pas s&apos;inscrire.</span></li>
          <li className="flex gap-3"><Sign kind="safe" className="mt-1 h-6 w-6" /><span><strong>Vous avez le droit de l&apos;inscrire.</strong> Votre nom est comparé aux dirigeants du Registre national des entreprises. Sinon, un dirigeant vous mandate.</span></li>
          <li className="flex gap-3"><Sign kind="safe" className="mt-1 h-6 w-6" /><span><strong>Votre adresse est professionnelle.</strong> Un code à 6 chiffres arrive sur votre adresse. Les messageries grand public sont refusées.</span></li>
        </ul>
        <p className="text-(--v2-ink-2)">La vérification de votre identité, de votre lien avec l&apos;entreprise et de votre téléphone vient ensuite&nbsp;: tout de suite, ou plus tard.</p>
      </Step>

      <Step n={2} id="certification" title="Certifier son entreprise, en quatre niveaux">
        <p>Chaque niveau ajoute une preuve. Plus le niveau est haut, plus un faux est facile à repérer.</p>
        <ol className="space-y-3">
          {LEVELS.map((l) => (
            <li key={l.n} className="flex gap-4 rounded-xl border-2 border-(--v2-line) bg-white p-4">
              <span className="v2-mono grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-(--v2-green) text-lg font-bold text-white" aria-hidden>{l.n}</span>
              <span><strong className="font-extrabold">Niveau {l.n}&nbsp;: {l.name}.</strong> <span className="text-(--v2-ink-2)">{l.text}</span></span>
            </li>
          ))}
        </ol>
        <p>Votre banque, votre expert-comptable ou votre assureur peut attester ces éléments pour vous&nbsp;: la banque connaît déjà votre SIREN, votre dirigeant et votre IBAN.</p>
      </Step>

      <Step n={3} id="analyse" title="Un mail arrive : les outils observent, les règles jugent" tone="white">
        <p>Un mail annonce un changement de RIB d&apos;un de vos fournisseurs, avec une facture à régler vite. Sentinelle l&apos;analyse en trois temps qui ne se mélangent jamais.</p>
        <div className="flex flex-wrap items-start gap-3 rounded-lg border-2 border-dashed border-(--v2-line) p-4 text-base">
          <Status ready={false} />
          <span><strong>Comment il le reçoit aujourd&apos;hui&nbsp;:</strong> vous collez l&apos;adresse ou l&apos;IBAN à vérifier, ou votre logiciel de comptabilité ou de factures les transmet. Le branchement direct sur votre messagerie est en construction.</span>
        </div>
        <ol className="grid gap-4 sm:grid-cols-3">
          {[
            ["Les outils observent", "Adresse de l'expéditeur, âge du domaine, IBAN comparé à l'IBAN certifié, annonces légales, signalements du réseau."],
            ["Les règles jugent", "Chaque signal a un poids fixe. Le même mail donne toujours le même score."],
            ["L'assistant explique", "Il met le verdict en mots simples. Il ne peut ni baisser le score, ni décider seul."],
          ].map(([t, d], i) => (
            <li key={t} className="rounded-xl bg-(--v2-paper) p-5">
              <p className="text-base font-extrabold uppercase tracking-wide text-(--v2-ink-2)">Temps {i + 1}</p>
              <p className="mt-1 text-lg font-extrabold">{t}</p>
              <p className="mt-2 text-base text-(--v2-ink-2)">{d}</p>
            </li>
          ))}
        </ol>
        <details className="group rounded-xl border-2 border-(--v2-ink) bg-white">
          <summary className="flex min-h-14 cursor-pointer items-center justify-between gap-4 px-5 font-extrabold">
            Détails techniques&nbsp;: le poids de chaque signal
            <span aria-hidden className="text-2xl leading-none group-open:rotate-45">+</span>
          </summary>
          <div className="space-y-5 border-t-2 border-(--v2-line) px-5 pb-5 pt-4 text-base">
            <p>Quelques poids par défaut. Votre entreprise peut les ajuster dans Réglages, Règles. Plusieurs signaux de natures différentes pèsent plus qu&apos;un seul signal fort.</p>
            {SIGNALS.map((g) => (
              <table key={g.family} className="w-full">
                <caption className="pb-1 text-left font-extrabold">{g.family}</caption>
                <thead className="sr-only"><tr><th scope="col">Signal</th><th scope="col">Poids</th></tr></thead>
                <tbody>
                  {g.rows.map(([label, w]) => (
                    <tr key={label} className="border-t border-(--v2-line)">
                      <td className="py-2 pr-4">{label}</td>
                      <td className="v2-mono w-12 py-2 text-right font-bold">{w}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ))}
            <p>Le seuil de vigilance se choisit par entreprise. Au-dessus, Sentinelle vous alerte. En dessous, il ne dérange personne.</p>
            <dl className="flex flex-wrap gap-x-8 gap-y-2">
              {THRESHOLDS.map((t) => (
                <div key={t.name} className="flex items-baseline gap-2"><dt>{t.name}</dt><dd className="v2-mono font-bold">{t.value}</dd></div>
              ))}
            </dl>
          </div>
        </details>
      </Step>

      <Step n={4} id="alerte" title="L'alerte : la bonne personne, une seule action">
        <h3 className="text-xl font-extrabold">Qui est prévenu</h3>
        <p>Sentinelle déduit le type de fraude, puis prévient les personnes choisies pour ce type dans Réglages, Équipe. À défaut, la personne concernée et les dirigeants. Si quelqu&apos;un est en congés, son responsable reçoit l&apos;alerte à sa place.</p>
        <h3 className="text-xl font-extrabold">Ce qu&apos;il faut faire</h3>
        <figure className="rounded-xl border-2 border-(--v2-ink) bg-white">
          <p className="flex items-center gap-3 rounded-t-[10px] bg-(--v2-red) px-5 py-3 text-lg font-extrabold text-white"><Sign kind="stop" /> Ne payez pas cette facture pour l&apos;instant.</p>
          <div className="p-5">
            <ul className="list-disc space-y-1 pl-6">
              <li>L&apos;adresse imite celle du fournisseur, à une lettre près.</li>
              <li>Cet IBAN n&apos;est pas celui que le fournisseur a certifié.</li>
            </ul>
            <p className="mt-4 flex items-center gap-3 font-bold text-(--v2-blue)"><Sign kind="act" /> Action&nbsp;: demander confirmation au fournisseur.</p>
          </div>
          <figcaption className="sr-only">Exemple d&apos;alerte affichée en tête d&apos;un mail</figcaption>
        </figure>
        <p className="text-xl font-extrabold">On alerte, on ne bloque pas. Le mail reste là, le virement reste possible&nbsp;: vous décidez, en sachant.</p>
      </Step>

      <Step n={5} id="confirmation" title="La confirmation : demander au vrai fournisseur" tone="white">
        <p>Un clic envoie la question au fournisseur, par son espace Sentinelle et jamais par l&apos;adresse du mail suspect. S&apos;il n&apos;a pas encore d&apos;espace, son contact connu peut répondre par un lien. La réponse tient en deux boutons.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border-2 border-(--v2-red) bg-(--v2-red-bg) p-5">
            <h3 className="flex items-center gap-3 text-lg font-extrabold"><Sign kind="stop" /> «&nbsp;Ce n&apos;est pas nous&nbsp;»</h3>
            <ul className="mt-3 list-disc space-y-1 pl-6 text-base">
              <li>La fraude est confirmée chez vous.</li>
              <li>L&apos;IBAN et le domaine rejoignent la base de menaces.</li>
              <li>Le fournisseur apprend qu&apos;on se fait passer pour lui.</li>
              <li>Ses autres clients du réseau sont prévenus, sans savoir qui a signalé.</li>
            </ul>
          </div>
          <div className="rounded-xl border-2 border-(--v2-green) bg-(--v2-green-bg) p-5">
            <h3 className="flex items-center gap-3 text-lg font-extrabold"><Sign kind="safe" /> «&nbsp;C&apos;est bien nous&nbsp;»</h3>
            <ul className="mt-3 list-disc space-y-1 pl-6 text-base">
              <li>L&apos;alerte se ferme.</li>
              <li>Sentinelle retient ce domaine et cet IBAN comme fiables pour ce fournisseur.</li>
              <li>La prochaine facture passe sans alerte.</li>
            </ul>
          </div>
        </div>
      </Step>

      <Step id="telephone" title="À savoir : valider une action sensible sur son téléphone">
        <p>Publier un RIB certifié, déclarer un IBAN ou créer une clé d&apos;accès&nbsp;: ces actions se confirment sur un téléphone déjà connecté à votre compte. Un pirate qui a volé votre mot de passe reste bloqué.</p>
        <p>Un simple «&nbsp;Accepter&nbsp;» ne suffit pas&nbsp;: l&apos;ordinateur affiche un code à 2 chiffres, vous le tapez sur le téléphone. Il expire en 2 minutes, accepte 3 essais et ne sert qu&apos;une fois. «&nbsp;Ce n&apos;est pas moi&nbsp;» refuse l&apos;action et la trace dans le journal.</p>
      </Step>

      <Step id="deja-paye" title="Si l'argent est déjà parti" tone="white">
        <p className="text-xl font-extrabold text-(--v2-red)">Chaque heure compte.</p>
        <p>Appelez votre banque tout de suite et demandez le «&nbsp;rappel des fonds&nbsp;». Portez plainte, puis prévenez votre assureur et votre expert-comptable. Sentinelle rassemble les preuves de l&apos;alerte pour la plainte et l&apos;assureur.</p>
        <p><Link href="/guide/deja-paye" className="v2-link">Lire la marche à suivre complète</Link></p>
      </Step>

      <Band tone="night" labelledBy="commencer">
        <Container className="flex flex-wrap items-center justify-between gap-6">
          <div className="max-w-2xl">
            <h2 id="commencer" className="text-balance text-3xl font-extrabold">Votre entreprise ne paie rien</h2>
            <p className="mt-3 text-lg text-(--v2-paper)">Votre banque, votre expert-comptable ou votre assureur financent la protection. Et si aucun n&apos;est encore partenaire, c&apos;est gratuit quand même.</p>
          </div>
          <Button href="/signup" variant="light">Créer ma page gratuite</Button>
        </Container>
      </Band>

      <NextLinks
        items={[
          { href: "/v2/securite", title: "Sécurité et données", text: "Comment vos données sont protégées, et qui peut y accéder." },
          { href: "/v2/questions", title: "Questions fréquentes", text: "Les réponses courtes aux questions des dirigeants." },
          { href: "/guide", title: "Que faire si… ?", text: "Les bons réflexes face à un faux RIB, une fraude au président ou un faux fournisseur." },
        ]}
      />
    </Shell>
  );
}
