import type { Metadata } from "next";
import { SceneArnaque } from "@/components/illustrations/scenes";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { FRAUD_STATS } from "@/core/site/fraud-stats";
import { HoverLink } from "@/components/site/hover-link";
import { Alveole, HexList, InPageToc, InShort, NextSteps, Section, SectionTitle, StatusBadge } from "@/components/site/kit";
import { PageHero, SiteShell } from "@/components/site/site-shell";
import { ScamFlowArt } from "./scam-flow";

export const metadata: Metadata = {
  title: "Observatoire de la fraude aux entreprises",
  description:
    "Les chiffres officiels de la fraude (Banque de France, Cybermalveillance.gouv.fr), les arnaques qui visent les TPE et PME, les signes à repérer et les bons réflexes.",
};

/**
 * OBSERVATOIRE DE LA FRAUDE (public, sans connexion).
 * RÈGLE : uniquement des chiffres publics vérifiés dans le document d'origine, avec leur source.
 * Aucune donnée de la base Sentinelle (l'instance de démonstration contient des données fictives).
 * Schéma de l'en-tête : le déroulé type d'une arnaque et le moment où Sentinelle intervient (./scam-flow.tsx).
 */

const BDF = {
  source: "Banque de France, Observatoire de la sécurité des moyens de paiement",
  title: "Rapport 2025 de l'OSMP, communiqué du 7 septembre 2026",
  href: "https://www.banque-france.fr/fr/publications-et-statistiques/publications/rapport-de-lobservatoire-de-la-securite-des-moyens-de-paiement-2025",
  pressHref: "https://www.banque-france.fr/system/files/2026-09/Communique_de_presse_du_rapport_2025.pdf",
};

// Montants 2025, en millions d'euros (communiqué de presse et page de publication de l'OSMP)
const TOTAL = 1241;
const BARS = [
  { label: "Fraude totale aux moyens de paiement", value: 1241, note: "+3,8 % sur un an", tone: "bg-slate-300" },
  { label: "Fraude par manipulation de la victime", value: 516, note: "+34 % sur un an, 41,6 % du total", tone: "bg-brand-700" },
  { label: "dont fraude par manipulation sur virement", value: 376, note: "73 % de la fraude par manipulation", tone: "bg-brand-900" },
];

const CYBER = {
  source: "Cybermalveillance.gouv.fr",
  title: "Communiqué du rapport d'activité, 26 mars 2026 (données 2025)",
  href: FRAUD_STATS[0].href,
};
const CYBER_STATS = [
  { value: "+170 %", text: "pour les fraudes au virement, tous publics. Elles s'étendent à la facturation électronique et à la gestion de la paie." },
  { value: "+45 %", text: "pour les piratages de comptes en ligne, première menace des professionnels." },
  { value: "+70 %", text: "pour l'hameçonnage, première menace tous publics confondus." },
  { value: "+517 %", text: "pour l'usurpation de numéro de téléphone." },
];

const ALLIANZ = FRAUD_STATS.find((s) => s.source.startsWith("Allianz"))!;

const EINVOICE_SOURCES = [
  { label: "impots.gouv.fr, « Je passe à la facturation électronique »", href: "https://www.impots.gouv.fr/professionnel/je-passe-la-facturation-electronique" },
  { label: "entreprendre.service-public.gouv.fr, « Mentions obligatoires sur une facture »", href: "https://entreprendre.service-public.gouv.fr/vosdroits/F31808" },
];

type Scam = { id: string; title: string; how: string; signs: string[]; reflex: string; guide: { href: string; label: string } };
const SCAMS: Scam[] = [
  {
    id: "faux-rib",
    title: "Le faux changement de RIB",
    how: "Un fournisseur, ou quelqu'un qui en a pris l'apparence, annonce de nouvelles coordonnées bancaires. Le virement suivant part chez l'escroc.",
    signs: ["Le nouveau RIB arrive par mail, parfois dans une conversation déjà en cours.", "La banque est à l'étranger, ou le titulaire du compte porte un autre nom.", "Une relance pressante accompagne la demande : facture en retard, pénalités."],
    reflex: "Rappelez le fournisseur au numéro que vous connaissiez déjà, jamais à celui du message. Faites valider tout changement par une seconde personne.",
    guide: { href: "/guide/faux-rib", label: "Un fournisseur m'annonce un nouveau RIB" },
  },
  {
    id: "fraude-au-president",
    title: "La fraude au président",
    how: "Un faux dirigeant, avocat ou commissaire aux comptes demande un virement urgent et confidentiel, souvent quand le vrai dirigeant est absent.",
    signs: ["La demande insiste sur le secret et l'urgence.", "Elle passe par un canal inhabituel : messagerie personnelle, nouveau numéro.", "Elle contourne la procédure de validation habituelle."],
    reflex: "Vérifiez de vive voix auprès du dirigeant, sur son numéro habituel. Une demande légitime supporte toujours une vérification.",
    guide: { href: "/guide/fraude-au-president", label: "« Le patron » me demande un virement urgent" },
  },
  {
    id: "fausse-facture",
    title: "La fausse facture et le faux fournisseur",
    how: "Une facture arrive pour une prestation jamais commandée, ou au nom d'un fournisseur qui n'existe pas. Son montant est souvent assez faible pour passer sans contrôle.",
    signs: ["Aucune commande ni bon de livraison ne correspond.", "L'échéance est très courte.", "Le fournisseur est inconnu de l'équipe, ou son SIREN ne mène à rien."],
    reflex: "Rapprochez chaque facture d'une commande. Vérifiez le SIREN du fournisseur dans les registres officiels avant le premier paiement.",
    guide: { href: "/guide/fausse-facture", label: "Je reçois une facture qui ne me dit rien" },
  },
  {
    id: "hameconnage",
    title: "L'hameçonnage",
    how: "Un mail ou un SMS imite votre messagerie, votre banque ou une administration pour vous faire saisir vos identifiants. Le compte piraté sert ensuite à tromper vos partenaires.",
    signs: ["On vous demande de cliquer pour vous connecter, payer ou débloquer un compte.", "L'adresse du lien ne correspond pas au site attendu.", "Une pièce jointe arrive sans que vous l'attendiez."],
    reflex: "Ne cliquez pas : tapez vous-même l'adresse du site. Si vous avez déjà saisi un mot de passe, changez-le et activez la double authentification.",
    guide: { href: "/guide/hameconnage", label: "Un mail me demande de cliquer et de me connecter" },
  },
  {
    id: "domaine-sosie",
    title: "L'usurpation par domaine sosie",
    how: "L'escroc achète une adresse presque identique à celle d'un partenaire ou à la vôtre, puis écrit à vos clients ou fournisseurs en son nom.",
    signs: ["Une lettre en plus ou en moins, un tiret, une autre extension.", "Une lettre remplacée par une autre qui lui ressemble, comme « l » pour « i ».", "Le message répond à un vrai échange, recopié depuis une boîte piratée."],
    reflex: "Comparez l'adresse avec celle d'un ancien échange. Pour répondre, écrivez un nouveau mail à l'adresse que vous connaissez plutôt que d'utiliser « Répondre ».",
    guide: { href: "/guide/domaine-sosie", label: "Un faux site imite le nom de mon entreprise" },
  },
  {
    id: "facture-electronique",
    title: "Les arnaques liées à la facture électronique",
    how: "La facturation électronique entre entreprises est en vigueur depuis le 1er septembre 2026. Elle s'étend aux PME et micro-entreprises à partir du 1er septembre 2027. Cybermalveillance.gouv.fr observe déjà des fraudes au virement dans ce domaine.",
    signs: ["Un message vous demande d'« activer » un compte ou de payer une inscription sur une plateforme.", "Un prétendu prestataire se dit imposé par l'administration.", "Une facture électronique correcte dans sa forme porte un IBAN qui a changé."],
    reflex: "Choisissez vous-même votre plateforme, depuis impots.gouv.fr. Une facture valide dans sa forme peut quand même payer un fraudeur : comparez toujours l'IBAN à celui que vous connaissez.",
    guide: { href: "/guide/fausse-facture", label: "Je reçois une facture qui ne me dit rien" },
  },
];

function SourceLink({ href, children, className = "" }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`underline decoration-slate-300 underline-offset-4 hover:text-slate-900 hover:decoration-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 ${className}`}
    >
      {children}
      <ExternalLink className="ml-1 inline h-3.5 w-3.5 align-[-2px]" aria-hidden />
      <span className="sr-only"> (s&apos;ouvre dans un nouvel onglet)</span>
    </a>
  );
}

const fmt = (n: number) => n.toLocaleString("fr-FR");
const TOC = [
  { href: "#deroule", label: "Le déroulé type d'une arnaque" },
  { href: "#chiffres", label: "Les chiffres officiels" },
  { href: "#arnaques", label: "Six arnaques à connaître" },
  { href: "#reseau", label: "L'observatoire du réseau" },
];

/** Le déroulé type, en texte : équivalent du schéma de l'en-tête, lisible sur tous les écrans. */
const FLOW = [
  { title: "Un message crédible", text: "Un mail, un SMS ou un appel au nom d'un fournisseur, d'un dirigeant ou de la banque.", sentinelle: "Sentinelle analyse le mail et signale un expéditeur qui imite un partenaire." },
  { title: "L'urgence et le secret", text: "Il faut payer aujourd'hui, sans en parler, sans passer par la procédure habituelle.", sentinelle: "Les mots de la pression font partie des signaux examinés." },
  { title: "Un nouveau RIB", text: "Les coordonnées bancaires changent, souvent vers un compte à l'étranger.", sentinelle: "L'IBAN est comparé à celui que le vrai partenaire a certifié. Sentinelle peut lui demander de confirmer." },
  { title: "Le virement part", text: "Une fois l'argent parti, chaque heure compte pour le récupérer.", sentinelle: "L'alerte arrive avant le paiement. Rien n'est bloqué : vous décidez, avec une explication claire." },
];

const linkCls = "font-medium text-brand-700 underline decoration-brand-200 underline-offset-4 hover:decoration-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700";

export default function ObservatoirePage() {
  return (
    <SiteShell>
      <PageHero
        title="Observatoire de la fraude aux entreprises"
        lead="Ce que disent les chiffres officiels, comment reconnaître les arnaques qui visent les TPE et PME, et ce que le réseau Sentinelle publiera quand il comptera assez de membres."
        updated="7 décembre 2026"
        art={<SceneArnaque className="h-auto w-full max-w-md lg:w-[30rem] lg:max-w-none" />}
      >
        <p className="mt-8 text-[15px] text-brand-100">
          Vous avez déjà payé un fraudeur&nbsp;?{" "}
          <Link href="/guide/deja-paye" className="font-semibold text-white underline underline-offset-4 hover:decoration-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
            Les gestes à faire maintenant
          </Link>
        </p>
      </PageHero>

      {/* En bref + sommaire */}
      <Section>
        <div className="grid gap-10 lg:grid-cols-[1fr_16rem] lg:gap-16">
          <div className="max-w-2xl">
            <InShort
              items={[
                <>La fraude par manipulation a atteint <strong className="font-semibold text-slate-900">516&nbsp;millions d&apos;euros</strong> en 2025 (+34&nbsp;%), surtout par virement (Banque de France).</>,
                <>L&apos;escroc ne pirate rien&nbsp;: il convainc quelqu&apos;un de payer, avec un message crédible, de l&apos;urgence et un nouveau RIB.</>,
                <>Le geste qui arrête presque tout&nbsp;: rappeler sur le numéro que vous connaissez déjà, jamais celui du message.</>,
              ]}
            />
          </div>
          <InPageToc items={TOC} />
        </div>
      </Section>

      {/* 1. Déroulé type */}
      <Section id="deroule" tone="sky" labelledBy="deroule-titre">
        <SectionTitle
          id="deroule-titre"
          title="Le déroulé type d'une arnaque au virement"
          lead="Quatre temps, presque toujours les mêmes. Sentinelle intervient avant le dernier, quand il est encore temps."
        />
        <div className="mt-8 rounded-2xl border border-brand-100 bg-white p-4 sm:p-6">
          <ScamFlowArt dark={false} className="mx-auto h-auto w-full max-w-md" />
        </div>
        <ol className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {FLOW.map((f, i) => (
            <li key={f.title} className="flex flex-col rounded-2xl border border-brand-100 bg-white p-5">
              <Alveole tone={i === 3 ? "beacon" : "night"} className="h-10 w-9 text-base font-semibold">
                <span className={i === 3 ? "text-brand-900" : "text-white"}>{i + 1}</span>
              </Alveole>
              <h3 className="mt-4 text-lg font-semibold text-slate-900">{f.title}</h3>
              <p className="mt-1.5 leading-relaxed text-slate-700">{f.text}</p>
              <p className="mt-4 border-t border-slate-200 pt-3 text-[15px] leading-relaxed text-slate-700">
                <span className="font-semibold text-brand-800">Ce que fait Sentinelle&nbsp;: </span>
                {f.sentinelle}
              </p>
            </li>
          ))}
        </ol>
        <p className="mt-6 text-[15px] text-slate-700">
          Le détail du fonctionnement&nbsp;: <Link href="/comment-ca-marche" className={linkCls}>Comment ça marche</Link>
        </p>
      </Section>

      {/* 2. Chiffres officiels */}
      <Section id="chiffres" labelledBy="chiffres-titre">
        <SectionTitle
          id="chiffres-titre"
          title="La fraude par manipulation progresse, et elle passe surtout par le virement"
          lead="La carte bancaire n'a jamais été aussi peu fraudée. Ce qui augmente, ce sont les fraudes où l'escroc convainc la victime de payer elle-même : faux conseiller, faux fournisseur, faux dirigeant."
        />

        <figure className="mt-10">
          <figcaption className="max-w-2xl text-base font-semibold text-slate-900">
            Fraude aux moyens de paiement en France en 2025, en millions d&apos;euros
          </figcaption>
          <table className="mt-5 w-full border-collapse text-left">
            <caption className="sr-only">Montants de fraude 2025 selon la Banque de France, en millions d&apos;euros</caption>
            <thead className="sr-only">
              <tr><th scope="col">Type de fraude</th><th scope="col">Montant et évolution</th></tr>
            </thead>
            <tbody>
              {BARS.map((b, i) => (
                <tr key={b.label} role="row" className="block border-t border-slate-200 py-4 first:border-t-0 md:grid md:grid-cols-[minmax(0,17rem)_1fr] md:items-center md:gap-6">
                  <th scope="row" role="rowheader" className={`block text-[15px] font-medium text-slate-800 ${i === 2 ? "md:pl-5" : ""}`}>
                    {b.label}
                  </th>
                  <td role="cell" className="mt-2 block md:mt-0">
                    <div className="flex items-center gap-3">
                      <div className="h-7 flex-1" aria-hidden>
                        <div className={`h-full rounded-r-sm ${b.tone}`} style={{ width: `${(b.value / TOTAL) * 100}%` }} />
                      </div>
                      <span className="w-24 shrink-0 text-right text-lg font-semibold tabular-nums text-slate-900">
                        {fmt(b.value)}&nbsp;M€
                      </span>
                    </div>
                    <span className="mt-1 block text-sm text-slate-600">{b.note}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-6 max-w-3xl text-sm leading-relaxed text-slate-600">
            Source&nbsp;: {BDF.source}, {BDF.title}.{" "}
            <SourceLink href={BDF.href}>Page de publication</SourceLink>{" "}
            et <SourceLink href={BDF.pressHref}>communiqué de presse (PDF)</SourceLink>. La part du virement (73&nbsp;%) est calculée à partir de ces deux montants.
          </p>
        </figure>

        <div className="mt-16 grid gap-10 lg:grid-cols-[1fr_20rem] lg:gap-16">
          <div>
            <h3 className="text-balance text-xl font-semibold text-slate-900">
              Ce que voient les équipes de Cybermalveillance.gouv.fr
            </h3>
            <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-slate-600">
              Évolution des demandes d&apos;assistance reçues en 2025 par rapport à 2024. Le dispositif national a assisté plus de 500&nbsp;000 victimes en 2025.
            </p>
            <dl className="mt-6 divide-y divide-slate-200 border-y border-slate-200">
              {CYBER_STATS.map((s) => (
                <div key={s.value} className="grid grid-cols-[6.5rem_1fr] gap-4 py-4 sm:grid-cols-[8rem_1fr]">
                  <dt className="text-2xl font-semibold tabular-nums tracking-tight text-brand-800">{s.value}</dt>
                  <dd className="max-w-xl self-center text-[15px] leading-relaxed text-slate-700">{s.text}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-sm text-slate-600">
              Source&nbsp;: {CYBER.source}, {CYBER.title}.{" "}
              <SourceLink href={CYBER.href}>Communiqué (PDF)</SourceLink>
            </p>
          </div>

          <aside aria-labelledby="grandes-entreprises" className="rounded-2xl border border-brand-100 bg-brand-50 p-6 lg:mt-12">
            <h3 id="grandes-entreprises" className="text-base font-semibold text-slate-900">Les grandes entreprises aussi</h3>
            <p className="mt-2 text-[15px] leading-relaxed text-slate-700">
              <span className="font-semibold text-slate-900">{ALLIANZ.value}</span> des ETI et grandes entreprises ont fait face à au moins une tentative de fraude en douze mois. Dans une TPE, la vérification repose souvent sur une seule personne.
            </p>
            <p className="mt-3 text-sm text-slate-600">
              Source&nbsp;: Allianz Trade, Baromètre Fraude 2026.{" "}
              <SourceLink href={ALLIANZ.href}>Article</SourceLink>
            </p>
          </aside>
        </div>
      </Section>

      {/* 3. Arnaques fréquentes */}
      <Section id="arnaques" tone="sky" labelledBy="arnaques-titre">
        <SectionTitle
          id="arnaques-titre"
          title="Six arnaques qui visent les TPE et PME"
          lead="Elles se ressemblent toutes : un message crédible, une urgence, un paiement. Pour chacune, les signes qui doivent alerter et le geste qui l'arrête."
        />

        <div className="mt-10 space-y-4">
          {SCAMS.map((s) => (
            <article key={s.id} id={s.id} aria-labelledby={`${s.id}-titre`} className="scroll-mt-24 rounded-2xl border border-brand-100 bg-white p-6 lg:grid lg:grid-cols-[17rem_1fr] lg:gap-12 lg:p-8">
              <div>
                <h3 id={`${s.id}-titre`} className="text-balance text-xl font-semibold text-slate-900">{s.title}</h3>
                <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-slate-600">{s.how}</p>
              </div>
              <div className="mt-5 grid gap-6 md:grid-cols-2 lg:mt-0">
                <div>
                  <h4 className="text-sm font-semibold text-slate-900">Ce qui doit alerter</h4>
                  <HexList className="mt-3 text-[15px]" items={s.signs} />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-slate-900">Le bon réflexe</h4>
                  <p className="mt-3 text-[15px] leading-relaxed text-slate-700">{s.reflex}</p>
                  <p className="mt-3 text-[15px]">
                    <Link href={s.guide.href} className={linkCls}>
                      Guide : {s.guide.label}
                    </Link>
                  </p>
                  {s.id === "facture-electronique" && (
                    <div className="mt-4 text-sm text-slate-600">
                      <p>Sources du calendrier&nbsp;:</p>
                      <ul className="mt-1 space-y-1">
                        {EINVOICE_SOURCES.map((src) => (
                          <li key={src.href}><SourceLink href={src.href}>{src.label}</SourceLink></li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
        <p className="mt-6 text-[15px] text-slate-700">
          Toutes les situations, étape par étape&nbsp;: <Link href="/guide" className={linkCls}>Que faire si… ?</Link>
        </p>
      </Section>

      {/* 4. Observatoire du réseau : en construction */}
      <Section id="reseau" tone="night" labelledBy="reseau-titre">
        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge status="building" />
        </div>
        <div className="mt-4">
          <SectionTitle
            id="reseau-titre"
            dark
            title="L'observatoire du réseau Sentinelle est en construction"
            lead="Nous ne publions encore aucun chiffre du réseau. Une tendance n'a de sens qu'avec assez de membres, et elle ne doit jamais permettre de reconnaître une entreprise."
          />
        </div>

        <div className="mt-12 grid gap-10 lg:grid-cols-3">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h3 className="text-lg font-semibold text-white">Ce qui fonctionne déjà</h3>
              <StatusBadge status="available" />
            </div>
            <HexList
              dark
              className="mt-4 text-[15px]"
              items={[
                "Une base de menaces partagée entre les membres : domaines, adresses mail, numéros de téléphone et IBAN signalés.",
                "Chaque valeur est gardée sous forme d'empreinte (hachage SHA-256), jamais en clair.",
                "Une entreprise compte pour une seule voix. Une valeur est « signalée » dès le premier signalement, « confirmée » quand au moins deux entreprises différentes la jugent frauduleuse, et plus souvent qu'on ne la juge légitime.",
                "Toute entreprise peut contester une entrée qui la concerne.",
              ]}
            />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h3 className="text-lg font-semibold text-white">Les indicateurs à publier</h3>
              <StatusBadge status="building" />
            </div>
            <p className="mt-4 text-[15px] leading-relaxed text-brand-100">Ils sont déjà calculés pour chaque membre dans sa console. Leur publication pour tout le réseau attend assez de membres.</p>
            <HexList
              dark
              className="mt-4 text-[15px]"
              items={[
                "Le nombre de menaces signalées et confirmées.",
                "Les types d'identifiants utilisés par les fraudeurs : domaine, mail, téléphone, IBAN.",
                "Le délai entre le premier signalement et la confirmation.",
              ]}
            />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">Les règles de publication</h3>
            <HexList
              dark
              className="mt-4 text-[15px]"
              items={[
                "Un seuil minimal de membres et de signalements pour chaque chiffre, fixé et rendu public avant la première édition.",
                "Jamais de liste de domaines, de mails ou d'IBAN en clair.",
                "Jamais l'identité de l'entreprise qui signale.",
                "La méthode de calcul publiée avec chaque chiffre.",
              ]}
            />
          </div>
        </div>
      </Section>

      {/* 5. Rejoindre */}
      <Section labelledBy="suite">
        <SectionTitle
          id="suite"
          title="Faites partie des entreprises qui se protègent entre elles"
          lead="Chaque entreprise vérifiée rend les usurpations plus faciles à repérer pour ses clients et ses fournisseurs. La page certifiée est gratuite."
        />
        <div className="mt-8 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-8">
          <HoverLink href="/signup">Créer ma page gratuite</HoverLink>
          <Link href="/newsletter" className={linkCls}>Recevoir « Le mois de la fraude »</Link>
        </div>
      </Section>

      <NextSteps
        items={[
          { href: "/guide", title: "Que faire si… ?", text: "Pour chaque arnaque, comment la reconnaître et quoi faire, étape par étape." },
          { href: "/comment-ca-marche", title: "Comment ça marche", text: "Comment Sentinelle vous prévient avant le paiement, sans rien bloquer." },
          { href: "/questions", title: "Questions fréquentes", text: "Qui paie, ce que Sentinelle lit et ne lit pas, ce qu'il fait d'une alerte." },
        ]}
      />
    </SiteShell>
  );
}
