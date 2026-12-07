import type { ReactNode } from "react";
import { Arrow, Bank, Browser, Bubble, Coin, Folder, Invoice, Label, Laptop, Link, Mail, NumberCell, Office, P, Padlock, Person, Phone, Rib, Scale, Scene, Sentinelle, Shield, Shop, Timer, Tray, Verified } from "./kit";

/**
 * SCÈNES du site public : des schémas annotés au style du kit d'illustration, lisibles sans le texte d'à côté.
 * Règle : lecture de gauche à droite (en colonne sur téléphone), étapes numérotées (NumberCell), une légende courte
 * sous chaque étape, des flèches entre les étapes, le dialogue dans des bulles, une seule touche orange au moment de réagir.
 * Aucune donnée fictive : pas de nom, de montant, d'IBAN ni de domaine.
 *
 * Chaque étape est dessinée dans une boîte de 190 × 170 ; `Diagram` la place en ligne (720 de large, dès 640 px d'écran)
 * ou en colonne (360 de large, sur téléphone). Une seule des deux versions est affichée, donc lue.
 */

type Step = { l1: string; l2?: string; beacon?: boolean; art: ReactNode };

const BOX_W = 190;
const BOX_H = 170;

function Diagram({ title, desc, steps, className, numbered = true, arrows = numbered }: { title: string; desc: string; steps: Step[]; className?: string; numbered?: boolean; arrows?: boolean }) {
  const n = steps.length;
  // En ligne : colonnes réparties sur 720
  const colW = 720 / n;
  const cx = (i: number) => colW * i + colW / 2;
  const top = numbered ? 70 : 30;
  const wideH = top + BOX_H + (steps.some((s) => s.l2) ? 86 : 62);
  // En colonne : une rangée par étape
  const rowH = 170;
  const k = 0.78; // échelle de la boîte en colonne
  const tallH = n * rowH + 10;
  return (
    <div className={className}>
      <Scene w={720} h={wideH} title={title} desc={desc} className="hidden h-auto w-full sm:block">
        {steps.map((s, i) => (
          <g key={i}>
            {numbered && <NumberCell n={i + 1} tone={s.beacon ? "beacon" : "night"} x={cx(i) - 18} y={16} />}
            <g transform={`translate(${cx(i) - BOX_W / 2} ${top})`}>{s.art}</g>
            <Label x={cx(i)} y={top + BOX_H + 34} size={20} weight={700}>{s.l1}</Label>
            {s.l2 && <Label x={cx(i)} y={top + BOX_H + 60} size={18} weight={500}>{s.l2}</Label>}
            {arrows && i < n - 1 && <Arrow from={[cx(i) + BOX_W / 2 + 4, top + BOX_H / 2]} to={[cx(i + 1) - BOX_W / 2 - 4, top + BOX_H / 2]} />}
          </g>
        ))}
      </Scene>
      <Scene w={360} h={tallH} title={title} desc={desc} className="h-auto w-full sm:hidden">
        {steps.map((s, i) => {
          const y = 10 + i * rowH;
          return (
            <g key={i}>
              <g transform={`translate(8 ${y}) scale(${k})`}>{s.art}</g>
              {numbered && <NumberCell n={i + 1} tone={s.beacon ? "beacon" : "night"} x={172} y={y + 22} s={0.8} />}
              <Label x={172} y={y + (numbered ? 90 : 62)} anchor="start" size={18} weight={700}>{s.l1}</Label>
              {s.l2 && <Label x={172} y={y + (numbered ? 114 : 86)} anchor="start" size={16} weight={500}>{s.l2}</Label>}
              {arrows && i < n - 1 && <Arrow from={[82, y + BOX_H * k + 4]} to={[82, y + rowH + 4]} />}
            </g>
          );
        })}
      </Scene>
    </div>
  );
}

/* ---------- Accueil ---------- */

/** La double vérification : un RIB suspect, le vrai fournisseur dément, ses autres clients sont prévenus. */
export function SceneDoubleVerif({ className }: { className?: string }) {
  return (
    <Diagram
      className={className}
      title="La double vérification en trois étapes"
      desc="1. Un nouveau RIB vous semble suspect : vous demandez au fournisseur si c'est lui. 2. Le vrai fournisseur répond : ce n'est pas nous. 3. Ses autres clients sont prévenus."
      steps={[
        { l1: "Un RIB suspect", l2: "vous demandez", art: <><Bubble text="C'est vous ?" w={120} x={20} y={0} s={1.25} /><Rib x={40} y={92} s={1} /></> },
        { l1: "Le vrai fournisseur", l2: "dément", beacon: true, art: <><Bubble text="Pas nous !" tone="alert" w={110} tail="right" x={26} y={0} s={1.25} /><Office x={50} y={80} s={0.7} /></> },
        {
          l1: "Ses autres clients", l2: "sont prévenus",
          art: (
            <>
              <Link from={[32, 110]} to={[158, 110]} dashed color={P.blueMid} />
              <Shop x={0} y={64} s={0.45} />
              <Shop x={127} y={64} s={0.45} />
              <Shop x={63} y={112} s={0.45} />
              <Mail ok x={67} y={4} s={0.58} />
            </>
          ),
        },
      ]}
    />
  );
}

/** Valider sur son téléphone : l'action sensible, le code tapé sur le téléphone, l'action validée. */
export function SceneValidation({ className }: { className?: string }) {
  return (
    <Diagram
      className={className}
      title="Une action sensible se valide sur le téléphone"
      desc="1. Vous publiez un RIB sur l'ordinateur. 2. Vous tapez sur votre téléphone le code affiché à l'écran. 3. L'action est validée ; un pirate qui a volé le mot de passe reste bloqué."
      steps={[
        { l1: "Publier un RIB", l2: "sur l'ordinateur", art: <><Laptop x={0} y={40} s={0.95} /><Rib x={62} y={62} s={0.6} /></> },
        { l1: "Taper le code", l2: "sur le téléphone", beacon: true, art: <><Person role="artisan" skin={3} x={0} y={50} s={0.95} /><Phone code x={112} y={30} s={1.05} /></> },
        { l1: "C'est validé", l2: "le pirate reste bloqué", art: <Sentinelle mood="ok" x={30} y={30} s={1.05} /> },
      ]}
    />
  );
}

/** Branché sur vos outils : ils envoient leurs informations, Sentinelle analyse, le doute arrive dans « À traiter ». */
export function SceneConnecteurs({ className }: { className?: string }) {
  return (
    <Diagram
      className={className}
      title="Vos outils envoient leurs informations à Sentinelle"
      desc="1. Votre comptabilité, vos factures ou votre logiciel de gestion envoient leurs informations. 2. Sentinelle les analyse. 3. Ce qui demande votre attention arrive dans « À traiter »."
      steps={[
        { l1: "Vos outils", l2: "envoient l'information", art: <><Invoice x={6} y={10} s={0.75} /><Laptop x={52} y={86} s={0.68} /></> },
        { l1: "Sentinelle", l2: "analyse", art: <><Sentinelle x={40} y={36} s={1.05} /></> },
        { l1: "Le doute arrive", l2: "dans « À traiter »", beacon: true, art: <Tray alert x={14} y={46} s={1.35} /> },
      ]}
    />
  );
}

/** Gratuit pour l'entreprise : la banque, le cabinet ou l'assureur équipe ses clients, reliés entre eux. */
export function SceneReseau({ className }: { className?: string }) {
  return (
    <Diagram
      className={className}
      title="Votre banque, votre cabinet ou votre assureur vous équipe"
      desc="1. Votre banque, votre expert-comptable ou votre assureur. 2. Il équipe ses clients : pour l'entreprise, zéro euro. 3. Ses clients sont reliés et se protègent entre eux."
      steps={[
        { l1: "Votre banque,", l2: "cabinet ou assureur", art: <Bank x={22} y={36} s={1.05} /> },
        { l1: "Vous équipe", l2: "pour 0 €", art: <><Shop x={6} y={50} s={0.85} /><Coin text="0 €" x={110} y={6} s={1.05} /></> },
        {
          l1: "Ses clients", l2: "se protègent entre eux",
          art: (
            <>
              <Link from={[34, 60]} to={[156, 60]} dashed color={P.blueMid} />
              <Link from={[34, 60]} to={[95, 140]} dashed color={P.blueMid} />
              <Link from={[156, 60]} to={[95, 140]} dashed color={P.blueMid} />
              <Shop x={0} y={18} s={0.48} />
              <Shop x={123} y={18} s={0.48} />
              <Shop x={61} y={104} s={0.48} />
              <Verified x={50} y={8} s={0.55} />
              <Verified x={173} y={8} s={0.55} />
              <Verified x={111} y={94} s={0.55} />
            </>
          ),
        },
      ]}
    />
  );
}

/* ---------- En-têtes de pages ---------- */

/** Comment ça marche : le faux RIB repéré avant le paiement. */
export function SceneFauxRib({ className }: { className?: string }) {
  return (
    <Diagram
      className={className}
      title="Un faux RIB repéré avant le paiement"
      desc="1. Un mail annonce un nouveau RIB. 2. Sentinelle repère ce qui cloche et alerte. 3. Vous vérifiez avant de payer."
      steps={[
        { l1: "Un mail annonce", l2: "un nouveau RIB", art: <><Mail x={10} y={20} s={1.2} /><Rib x={70} y={96} s={0.95} /></> },
        { l1: "Sentinelle", l2: "alerte", beacon: true, art: <Sentinelle mood="alerte" x={24} y={40} s={1} /> },
        { l1: "Vous vérifiez", l2: "avant de payer", art: <><Person role="commercante" skin={1} x={0} y={50} s={0.95} /><Bubble text="Je vérifie" tone="ok" w={100} tail="left" x={84} y={0} s={1.05} /></> },
      ]}
    />
  );
}

/** Observatoire : l'arnaque au virement, arrêtée avant le paiement. */
export function SceneArnaque({ className }: { className?: string }) {
  return (
    <Diagram
      className={className}
      title="Une arnaque arrêtée avant le virement"
      desc="1. Un message pressant arrive. 2. Il apporte un nouveau RIB. 3. Sentinelle alerte avant que le virement parte."
      steps={[
        { l1: "Un message", l2: "pressant", art: <><Bubble text="C'est urgent !" w={124} x={10} y={0} s={1.2} /><Mail x={44} y={94} s={1} /></> },
        { l1: "Un nouveau", l2: "RIB", art: <><Invoice x={10} y={14} s={1.05} /><Timer x={110} y={70} s={1} /></> },
        { l1: "Sentinelle alerte", l2: "avant le virement", beacon: true, art: <Sentinelle mood="alerte" x={24} y={40} s={1} /> },
      ]}
    />
  );
}

/** Guide : au moindre doute, on rappelle sur le numéro déjà connu. */
export function SceneGuide({ className }: { className?: string }) {
  return (
    <Diagram
      className={className}
      title="Au moindre doute, rappelez sur le numéro connu"
      desc="1. Un message vous presse. 2. Vous rappelez sur le numéro que vous connaissez déjà, pas celui du message. 3. Le vrai interlocuteur confirme ou dément."
      steps={[
        { l1: "Un message", l2: "vous presse", beacon: true, art: <Mail alert x={30} y={52} s={1.3} /> },
        { l1: "Rappelez le numéro", l2: "que vous connaissez", art: <><Person role="commercante" skin={3} x={0} y={50} s={0.95} /><Phone screen="call" x={116} y={30} s={1.05} /></> },
        { l1: "Le vrai fournisseur", l2: "vous répond", art: <><Office x={20} y={40} s={0.95} /><Verified x={110} y={20} s={1.1} /></> },
      ]}
    />
  );
}

/** Questions : une question, une réponse claire. */
export function SceneQuestions({ className }: { className?: string }) {
  return (
    <Diagram
      className={className}
      numbered={false}
      arrows
      title="Vos questions, nos réponses"
      desc="Une question : qui paie ? La réponse de Sentinelle : pas vous."
      steps={[
        { l1: "Votre question", art: <><Person role="comptable" skin={2} x={10} y={60} s={0.9} /><Bubble text="Qui paie ?" w={104} x={58} y={0} s={1.2} /></> },
        { l1: "Une réponse claire", art: <><Sentinelle mood="ok" x={0} y={50} s={0.95} /><Bubble text="Pas vous." tone="ok" w={96} tail="left" x={70} y={0} s={1.2} /></> },
      ]}
    />
  );
}

/** Lettre mensuelle : les bons réflexes, une fois par mois. */
export function SceneLettre({ className }: { className?: string }) {
  return (
    <Diagram
      className={className}
      numbered={false}
      arrows
      title="Les bons réflexes, chaque mois dans votre boîte"
      desc="Une lettre par mois arrive dans votre boîte ; vous y trouvez les bons réflexes contre les arnaques."
      steps={[
        { l1: "Une lettre", l2: "par mois", art: <Mail ok x={30} y={50} s={1.3} /> },
        { l1: "Les bons réflexes", l2: "contre les arnaques", art: <><Person role="artisan" skin={1} x={0} y={50} s={0.95} /><Shield ok x={106} y={36} s={0.95} /></> },
      ]}
    />
  );
}

/** Nouveautés : ce qui est livré, ce qui est en construction. */
export function SceneNouveautes({ className }: { className?: string }) {
  return (
    <Diagram
      className={className}
      numbered={false}
      title="Ce qui est livré, ce qui arrive"
      desc="À gauche, ce qui est déjà disponible, coché. À droite, ce qui est en construction."
      steps={[
        { l1: "Déjà livré", l2: "disponible", art: <><Verified x={58} y={24} s={2.1} /></> },
        {
          l1: "En construction", l2: "annoncé ici",
          art: (
            <>
              <polygon points="95,4 165,44 165,124 95,164 25,124 25,44" fill={P.white} stroke={P.night} strokeWidth={2} strokeDasharray="6 6" strokeLinejoin="round" />
              <Timer x={60} y={44} s={1} />
            </>
          ),
        },
      ]}
    />
  );
}

/** Équipe : pour qui Sentinelle est fait. */
export function SceneEquipe({ className }: { className?: string }) {
  return (
    <Diagram
      className={className}
      numbered={false}
      title="Pour toutes les petites entreprises"
      desc="Sentinelle est conçu pour les commerces, les artisans et les dirigeants de TPE et PME."
      steps={[
        { l1: "Les commerces", art: <Person role="commercante" skin={1} x={35} y={40} s={1.1} /> },
        { l1: "Les artisans", art: <Person role="artisan" skin={3} x={35} y={40} s={1.1} /> },
        { l1: "Les dirigeants", art: <Person role="dirigeante" skin={2} x={35} y={40} s={1.1} /> },
      ]}
    />
  );
}

/** Accessibilité : un site lisible par tous. */
export function SceneAccessibilite({ className }: { className?: string }) {
  return (
    <Diagram
      className={className}
      numbered={false}
      title="Un site lisible par tous"
      desc="Le site se lit au clavier, sur téléphone et avec un lecteur d'écran."
      steps={[
        { l1: "Au clavier", art: <Laptop x={0} y={40} s={0.95} /> },
        { l1: "Sur téléphone", art: <Phone x={60} y={22} s={1.2} /> },
        { l1: "Lecteur d'écran", art: <><Person role="banquier" skin={2} x={0} y={50} s={0.95} /><Bubble text="" w={84} x={96} y={14} s={1.1} /></> },
      ]}
    />
  );
}

/** Confidentialité : le moins de données, protégées, jamais revendues. */
export function SceneConfidentialite({ className }: { className?: string }) {
  return (
    <Diagram
      className={className}
      numbered={false}
      title="Vos données, gardées au minimum"
      desc="Sentinelle garde le moins de données possible, les protège, et ne les revend jamais."
      steps={[
        { l1: "Le minimum", l2: "de données", art: <Folder x={30} y={50} s={1.3} /> },
        { l1: "Protégées", art: <Padlock x={52} y={30} s={1.25} /> },
        { l1: "Jamais revendues", art: <Shield ok x={52} y={30} s={1.1} /> },
      ]}
    />
  );
}

/** Mentions légales : qui édite le service, où il est hébergé, dans quel cadre. */
export function SceneMentionsLegales({ className }: { className?: string }) {
  return (
    <Diagram
      className={className}
      numbered={false}
      title="Qui édite Sentinelle"
      desc="Les mentions légales : l'éditeur du service, son hébergement et le cadre légal."
      steps={[
        { l1: "L'éditeur", art: <Office x={45} y={20} s={1.05} /> },
        { l1: "L'hébergement", art: <Browser x={8} y={30} s={0.8} /> },
        { l1: "Le cadre légal", art: <Scale x={20} y={40} s={1.25} /> },
      ]}
    />
  );
}
