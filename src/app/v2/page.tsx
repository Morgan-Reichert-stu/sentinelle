import type { Metadata } from "next";
import Link from "next/link";
import { Shell } from "@/components/v2/shell";
import { Band, Button, Container, Faq, H2, Pill, Sign, Status, type SignKind } from "@/components/v2/kit";
import { CheckBox } from "@/components/v2/check-box";

export const metadata: Metadata = {
  title: { absolute: "Sentinelle (V2) : ne payez plus jamais un escroc" },
  description: "Faux RIB, fraude au président, faux fournisseur : Sentinelle les repère avant le virement. Gratuit pour les TPE et PME, conçu en France.",
};

/**
 * ACCUEIL V2. Même contenu que /site, autre direction (docs/DA-V2.md).
 * Ordre de la page = parcours psychologique : 1. se reconnaître (« ça m'arrive »), 2. un geste tout de suite (vérifier),
 * 3. un réflexe simple à retenir, 4. la preuve que ça marche, 5. lever l'objection du prix, 6. répondre aux doutes.
 * Règles : aucune donnée fictive (ni nom, ni domaine, ni IBAN) ; seulement ce qui existe ou est en construction.
 */

/** Les leviers que les escrocs utilisent (Cialdini : autorité, urgence, rareté) : les nommer aide à les reconnaître. */
const RED_FLAGS: { t: string; d: string }[] = [
  { t: "« C'est urgent »", d: "On vous presse pour que vous n'ayez pas le temps de vérifier." },
  { t: "« C'est le patron qui le demande »", d: "L'autorité d'un dirigeant, d'une banque ou d'un avocat sert à couper court." },
  { t: "« Nos coordonnées bancaires changent »", d: "Un nouveau RIB, annoncé par mail, juste avant une facture." },
  { t: "« N'en parlez à personne »", d: "La confidentialité isole la personne qui va payer." },
];

const SITUATIONS = [
  { kind: "care" as SignKind, t: "J'ai reçu un nouveau RIB", a: "Le vérifier tout de suite", href: "#verifier" },
  { kind: "care" as SignKind, t: "On me demande un virement urgent", a: "Les bons réflexes", href: "/guide/fraude-au-president" },
  { kind: "stop" as SignKind, t: "J'ai déjà payé", a: "Que faire maintenant", href: "/guide/deja-paye" },
];

/** Le réflexe en trois gestes : une règle courte se retient (et se transmet à l'équipe). */
const REFLEX: { kind: SignKind; t: string; d: string }[] = [
  { kind: "stop", t: "Je ne paie pas tout de suite", d: "Une demande pressante est une raison de ralentir, pas d'accélérer. Sentinelle alerte, il ne bloque jamais : vous gardez la main." },
  { kind: "care", t: "Je vérifie", d: "Sentinelle compare l'IBAN à celui que le fournisseur a certifié, l'adresse du mail, l'âge du domaine, vos habitudes et les signalements du réseau." },
  { kind: "act", t: "Je demande au vrai fournisseur", d: "En un clic, par son espace Sentinelle, jamais par l'adresse du mail suspect. Il répond en deux boutons." },
];

const READY_NOW = [
  { t: "Vérifier un IBAN ou un mail", d: "En haut de cette page ou dans votre espace. Réponse immédiate, sans compte." },
  { t: "Une page entreprise certifiée", d: "Vos partenaires retrouvent votre vraie identité et votre vrai IBAN." },
  { t: "La confirmation par le vrai fournisseur", d: "Un doute sur une demande ? Posez la question au fournisseur, en un clic." },
];

const PLANS = [
  { name: "Votre entreprise", price: "Gratuit", cta: "Créer ma page gratuite", href: "/signup", text: "Toujours gratuit pour les TPE et PME, protection comprise. Même si votre banque n'est pas encore partenaire.", items: ["Page entreprise certifiée et badge à poser sur son site", "Vérification des IBAN, mails et factures", "Confirmation par le vrai fournisseur", "Alerte si quelqu'un se fait passer pour vous"], featured: true },
  { name: "Expert-comptable", price: "Sur devis", cta: "Équiper mes clients", href: "/signup?partenaire=1", text: "Vous équipez votre portefeuille de clients.", items: ["Équiper vos clients par leur SIREN", "Attester l'identité et le dirigeant", "Vue d'ensemble, sans mails ni IBAN", "Vos clients protégés entre eux"] },
  { name: "Banque ou assureur", price: "Sur devis", cta: "L'offre partenaires", href: "/partenaires-reseau", text: "Vous financez la protection de vos clients professionnels.", items: ["Certifier dès l'ouverture du compte pro", "Attester l'IBAN de vos clients", "Moins de sinistres de fraude", "API pour vos outils"] },
];

const FAQ = [
  { q: "Qui paie ?", a: <p>Pas vous. Sentinelle est gratuit pour les TPE et PME, protection comprise. Ce sont les banques, les experts-comptables et les assureurs qui financent&nbsp;: une fraude évitée chez leurs clients leur évite aussi un sinistre ou un litige.</p> },
  { q: "Et si ma banque n'est pas partenaire ?", a: <p>C&apos;est gratuit quand même. Vous créez la page de votre entreprise vous-même et prouvez chaque élément&nbsp;: SIREN, adresse pro, domaine, IBAN, dirigeant. Un partenaire peut seulement attester certains éléments pour aller plus vite.</p> },
  { q: "Lisez-vous mes mails ?", a: <p>Sentinelle ne lit que ce qu&apos;on lui transmet, sans rien pouvoir modifier&nbsp;: l&apos;expéditeur, l&apos;objet et le texte. Il ne se branche pas encore directement sur votre messagerie&nbsp;: aujourd&apos;hui, vous collez une adresse ou un IBAN à vérifier, ou votre logiciel connecté les transmet. <Link href="/connecteurs" className="v2-link">Voir les connecteurs</Link></p> },
  { q: "Sentinelle bloque-t-il mes paiements ?", a: <p>Non. Sentinelle alerte, il ne bloque jamais. L&apos;alerte explique ce qui cloche et l&apos;action à faire. La décision reste la vôtre.</p> },
  { q: "Mes données sont-elles revendues ?", a: <p>Non. Pas de publicité, pas de revente, pas de traceur publicitaire. La base de données des comptes est hébergée dans l&apos;Union européenne, à Francfort. <Link href="/v2/securite" className="v2-link">Sécurité et données</Link></p> },
  { q: "J'ai déjà payé. Que faire ?", a: <p>Appelez votre banque tout de suite et demandez un «&nbsp;rappel des fonds&nbsp;»&nbsp;: chaque heure compte. Puis portez plainte et signalez l&apos;arnaque sur Cybermalveillance.gouv.fr. <Link href="/guide/deja-paye" className="v2-link">Le guide, étape par étape</Link></p> },
];

export default function V2Home() {
  return (
    <Shell>
      {/* 1. Héros : la promesse, puis tout de suite un geste possible */}
      <section aria-labelledby="titre" className="border-b-2 border-(--v2-ink) py-12 sm:py-16 lg:py-20">
        <Container className="grid items-start gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-14">
          <div>
            <Pill kind="safe">Gratuit pour votre entreprise</Pill>
            <h1 id="titre" className="mt-5 text-balance text-[2.6rem] font-extrabold leading-[1.05] tracking-tight sm:text-[3.6rem] lg:text-[4.2rem]">
              Ne payez plus jamais un escroc.
            </h1>
            <p className="mt-5 max-w-xl text-pretty text-xl text-(--v2-ink-2)">
              Faux RIB, fraude au président, faux fournisseur&nbsp;: <span translate="no">Sentinelle</span> les repère avant le virement. Conçu en France pour les TPE et PME.
            </p>
            <div id="verifier" className="mt-8 scroll-mt-24"><CheckBox /></div>
          </div>
          {/* Les signaux d'alerte : nommer la manipulation aide à la reconnaître */}
          <aside aria-labelledby="signaux" className="rounded-xl bg-(--v2-amber-bg) p-6 sm:p-8">
            <h2 id="signaux" className="flex items-center gap-3 text-xl font-extrabold text-(--v2-ink)">
              <Sign kind="care" className="h-9 w-9" /> Quatre phrases qui doivent vous arrêter
            </h2>
            <ul className="mt-5 space-y-4">
              {RED_FLAGS.map((f) => (
                <li key={f.t} className="rounded-lg bg-white p-4">
                  <p className="text-lg font-extrabold">{f.t}</p>
                  <p className="mt-1 text-base text-(--v2-ink-2)">{f.d}</p>
                </li>
              ))}
            </ul>
            <p className="mt-5 text-base font-bold text-(--v2-ink)">Ça arrive à des gens attentifs. Les escrocs comptent sur la pression, pas sur la naïveté.</p>
          </aside>
        </Container>
      </section>

      {/* 2. Se reconnaître : trois entrées directes */}
      <section aria-labelledby="situations" className="bg-white py-10">
        <Container>
          <h2 id="situations" className="text-2xl font-extrabold">Que vous arrive-t-il&nbsp;?</h2>
          <ul className="mt-5 grid gap-4 md:grid-cols-3">
            {SITUATIONS.map((s) => (
              <li key={s.t}>
                <Link href={s.href} className="v2-anim group flex h-full items-start gap-4 rounded-xl border-2 border-(--v2-line) p-5 hover:border-(--v2-ink)">
                  <Sign kind={s.kind} className="mt-0.5 h-9 w-9" />
                  <span>
                    <span className="block text-lg font-extrabold">{s.t}</span>
                    <span className="mt-1 block text-base font-bold text-(--v2-blue) underline decoration-2 underline-offset-4">{s.a}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* 3. Le réflexe en trois gestes */}
      <Band labelledBy="reflexe-titre">
        <Container>
          <H2 id="reflexe-titre" lead="Une règle courte se retient, et se transmet à toute l'équipe. Sentinelle vous accompagne à chaque geste.">
            Le bon réflexe tient en trois gestes
          </H2>
          <ol className="mt-10 grid gap-5 md:grid-cols-3">
            {REFLEX.map((r, i) => (
              <li key={r.t} className="flex flex-col rounded-xl border-2 border-(--v2-ink) bg-white p-6">
                <div className="flex items-center gap-3">
                  <Sign kind={r.kind} className="h-11 w-11" />
                  <span className="text-base font-extrabold uppercase tracking-wide text-(--v2-ink-2)">Geste {i + 1}</span>
                </div>
                <h3 className="mt-4 text-xl font-extrabold">{r.t}</h3>
                <p className="mt-2 text-base text-(--v2-ink-2)">{r.d}</p>
              </li>
            ))}
          </ol>
        </Container>
      </Band>

      {/* 4. Le verdict : une alerte = une raison + une action (exemple générique, sans donnée fictive) */}
      <Band tone="white" labelledBy="verdict-titre">
        <Container className="grid items-start gap-12 lg:grid-cols-2">
          <div>
            <H2 id="verdict-titre" lead="Pas un score incompréhensible : ce qui cloche, en français clair, et ce qu'il faut faire. L'alerte va à la personne qui doit agir.">
              Un verdict clair, avec la raison
            </H2>
            <h3 className="mt-8 text-xl font-extrabold">Dès aujourd&apos;hui, sans rien brancher</h3>
            <ul className="mt-4 space-y-4">
              {READY_NOW.map((r) => (
                <li key={r.t} className="flex gap-3">
                  <Sign kind="safe" className="mt-0.5 h-7 w-7" />
                  <span><strong className="font-extrabold">{r.t}.</strong> <span className="text-(--v2-ink-2)">{r.d}</span></span>
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap items-center gap-3 rounded-lg border-2 border-dashed border-(--v2-line) p-4 text-base">
              <Status ready={false} />
              <span>Branchement direct sur votre messagerie. D&apos;ici là, votre logiciel de comptabilité ou de factures peut transmettre les IBAN et les factures.</span>
            </div>
            <p className="mt-6"><Link href="/v2/comment-ca-marche" className="v2-link">Comment ça marche, étape par étape</Link></p>
          </div>
          <figure className="rounded-xl border-2 border-(--v2-ink) bg-white shadow-[6px_6px_0_var(--v2-ink)]">
            <div className="flex items-center gap-3 rounded-t-[10px] bg-(--v2-red) px-5 py-3 text-white">
              <Sign kind="stop" />
              <p className="text-lg font-extrabold">Stop&nbsp;: ne payez pas cette facture pour l&apos;instant</p>
            </div>
            <div className="p-5 sm:p-6">
              <p className="text-base font-extrabold uppercase tracking-wide text-(--v2-ink-2)">Pourquoi</p>
              <ul className="mt-2 list-disc space-y-1 pl-6">
                <li>L&apos;adresse imite celle du fournisseur, à une lettre près.</li>
                <li>Cet IBAN n&apos;est pas celui que le fournisseur a certifié.</li>
              </ul>
              <p className="mt-5 text-base font-extrabold uppercase tracking-wide text-(--v2-ink-2)">Que faire</p>
              <p className="mt-2 flex items-center gap-3 rounded-lg bg-(--v2-blue-bg) p-3 font-bold text-(--v2-blue)">
                <Sign kind="act" /> Demander confirmation au fournisseur
              </p>
            </div>
            <figcaption className="border-t-2 border-(--v2-line) px-5 py-3 text-base text-(--v2-ink-2)">Exemple d&apos;alerte affichée en tête d&apos;un mail. On alerte, on ne bloque pas&nbsp;: vous décidez, en sachant.</figcaption>
          </figure>
        </Container>
      </Band>

      {/* 5. Le réseau : chaque réponse protège les autres */}
      <Band tone="night" labelledBy="reseau-titre">
        <Container className="grid items-center gap-10 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <H2 id="reseau-titre" dark lead="Quand le vrai fournisseur dément un changement de RIB, ses autres clients sont prévenus tout de suite. Chaque membre protège les autres.">
              «&nbsp;Ce n&apos;est pas nous.&nbsp;»
            </H2>
            <p className="mt-6 text-lg text-(--v2-paper)">Proposé par ceux qui connaissent déjà votre entreprise&nbsp;: votre banque, votre expert-comptable, votre assureur.</p>
            <p className="mt-6"><Link href="/partenaires-reseau" className="v2-link">Le réseau et ses partenaires</Link></p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
            <div className="rounded-xl bg-white p-5 text-(--v2-ink)">
              <p className="flex items-center gap-3 text-lg font-extrabold"><Sign kind="stop" /> «&nbsp;Ce n&apos;est pas nous&nbsp;»</p>
              <p className="mt-2 text-base text-(--v2-ink-2)">Fraude confirmée, signalée au réseau, et le fournisseur apprend qu&apos;on se fait passer pour lui.</p>
            </div>
            <div className="rounded-xl bg-white p-5 text-(--v2-ink)">
              <p className="flex items-center gap-3 text-lg font-extrabold"><Sign kind="safe" /> «&nbsp;C&apos;est bien nous&nbsp;»</p>
              <p className="mt-2 text-base text-(--v2-ink-2)">L&apos;alerte se ferme. La prochaine facture de ce fournisseur passe sans alerte.</p>
            </div>
          </div>
        </Container>
      </Band>

      {/* 6. Le prix : lever l'objection d'un mot */}
      <Band id="tarifs" labelledBy="tarifs-titre">
        <Container>
          <H2 id="tarifs-titre" lead="Vous ne payez rien, même si votre banque n'est pas encore partenaire. Les banques, les experts-comptables et les assureurs financent : une fraude évitée chez leurs clients leur évite aussi un sinistre ou un litige.">
            Gratuit pour votre entreprise
          </H2>
          <div className="mt-10 grid gap-5 lg:grid-cols-3">
            {PLANS.map((p) => (
              <div key={p.name} className={`flex flex-col rounded-xl border-2 p-6 sm:p-7 ${p.featured ? "border-(--v2-ink) bg-white shadow-[6px_6px_0_var(--v2-ink)]" : "border-(--v2-line) bg-(--v2-paper)"}`}>
                <h3 className="text-lg font-extrabold">{p.name}</h3>
                <p className={`mt-1 text-3xl font-extrabold ${p.featured ? "text-(--v2-green)" : ""}`}>{p.price}</p>
                <p className="mt-2 text-base text-(--v2-ink-2)">{p.text}</p>
                <ul className="mt-5 flex-1 space-y-2 text-base">
                  {p.items.map((it) => (
                    <li key={it} className="flex gap-2.5"><Sign kind="safe" className="mt-0.5 h-5 w-5" /> {it}</li>
                  ))}
                </ul>
                <Button href={p.href} variant={p.featured ? "primary" : "secondary"} className="mt-6 w-full">{p.cta}</Button>
              </div>
            ))}
          </div>
        </Container>
      </Band>

      {/* 7. Les doutes */}
      <Band tone="white" labelledBy="faq-titre">
        <Container narrow>
          <H2 id="faq-titre" lead="Les réponses aux questions que se posent les dirigeants avant de commencer.">Questions fréquentes</H2>
          <div className="mt-8"><Faq items={FAQ} /></div>
          <p className="mt-6"><Link href="/v2/questions" className="v2-link">Toutes les questions</Link></p>
        </Container>
      </Band>

      {/* 8. Dernier appel à l'action */}
      <section aria-labelledby="fin" className="border-t-2 border-(--v2-ink) bg-(--v2-green-bg) py-14">
        <Container className="flex flex-wrap items-center justify-between gap-6">
          <div>
            <h2 id="fin" className="text-balance text-2xl font-extrabold sm:text-3xl">Créez la page certifiée de votre entreprise</h2>
            <p className="mt-2 text-lg text-(--v2-ink-2)">Gratuit, guidé par votre SIREN.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button href="/signup">Créer ma page gratuite</Button>
            <Button href="/partenaires-reseau" variant="secondary">Je suis banque, cabinet ou assureur</Button>
          </div>
        </Container>
      </section>
    </Shell>
  );
}
