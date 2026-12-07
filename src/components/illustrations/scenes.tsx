import { Arrow, Bank, Bubble, Cells, Folder, Ground, Invoice, Laptop, Link, Mail, Office, P, Padlock, Person, Phone, Rib, Scale, Scene, Sentinelle, Shop, Verified } from "./kit";

/**
 * SCÈNES composées avec le kit (une scène = une idée). Aucune donnée fictive : pas de nom, de montant, d'IBAN.
 * Chaque scène a un titre et une description pour les lecteurs d'écran.
 */

/** Le faux RIB repéré : un mail suspect arrive, la Sentinelle lève le fanion avant le paiement. */
export function SceneFauxRib({ className }: { className?: string }) {
  return (
    <Scene w={560} h={360} className={className} title="Un faux RIB repéré avant le paiement" desc="Une commerçante reçoit un mail qui annonce un nouveau RIB. La Sentinelle lève un fanion orange et dit : ne payez pas.">
      <Cells x={470} y={22} n={3} />
      <Ground x={30} y={318} w={500} />
      <Mail alert x={44} y={60} s={1.1} />
      <Arrow from={[160, 96]} to={[206, 150]} />
      <Laptop alert x={150} y={196} s={0.95} />
      <Person role="commercante" skin={1} x={56} y={198} s={1} />
      <Sentinelle mood="alerte" x={392} y={186} s={1.05} />
      <Bubble text="Ne payez pas" tone="alert" w={150} tail="right" x={330} y={110} />
    </Scene>
  );
}

/** La double vérification : on demande au vrai fournisseur, qui répond « Ce n'est pas nous ». */
export function SceneDoubleVerif({ className }: { className?: string }) {
  return (
    <Scene w={560} h={360} className={className} title="On demande au vrai fournisseur" desc="Une entreprise demande à son fournisseur s'il a vraiment changé de RIB. Le fournisseur répond que ce n'est pas lui. La Sentinelle relaie la question entre les deux.">
      <Ground x={20} y={318} w={520} />
      <Shop x={28} y={188} s={0.95} />
      <Person role="dirigeante" skin={2} x={150} y={206} s={0.92} />
      <Office x={430} y={176} s={1.05} />
      <Person role="comptable" skin={0} x={326} y={206} s={0.92} />
      <Sentinelle mood="veille" x={236} y={40} s={0.85} />
      <Bubble text="C'est vous ?" w={128} x={56} y={98} />
      <Bubble text="Ce n'est pas nous" tone="alert" w={170} tail="right" x={350} y={98} />
      <Link from={[192, 160]} to={[240, 120]} dashed color={P.blueMid} />
      <Link from={[324, 120]} to={[372, 160]} dashed color={P.blueMid} />
    </Scene>
  );
}

/** Le réseau : la banque (ou le cabinet) au centre équipe ses clients, reliés entre eux. */
export function SceneReseau({ className }: { className?: string }) {
  // Commerces (échelle 0,8 : 112 × 101) aux quatre coins, banque au centre en bas ; aucun lien ne traverse un bâtiment
  return (
    <Scene w={560} h={360} className={className} title="Votre banque équipe ses clients, reliés entre eux" desc="Une banque au centre équipe quatre commerces. Chacun est vérifié, et les commerces sont reliés entre eux : quand l'un repère une fraude, les autres sont prévenus.">
      <Ground x={30} y={318} w={500} />
      {/* équipés par la banque (traits pleins) */}
      <Link from={[226, 232]} to={[150, 132]} />
      <Link from={[334, 232]} to={[410, 132]} />
      <Link from={[210, 290]} to={[154, 290]} />
      <Link from={[350, 290]} to={[406, 290]} />
      {/* reliés entre eux (pointillés) */}
      <Link from={[154, 70]} to={[406, 70]} dashed color={P.blueMid} />
      <Link from={[98, 132]} to={[98, 216]} dashed color={P.blueMid} />
      <Link from={[462, 132]} to={[462, 216]} dashed color={P.blueMid} />
      <Bank x={210} y={196} s={1} />
      {([[42, 30], [406, 30], [42, 216], [406, 216]] as const).map(([x, y], i) => (
        <g key={i}>
          <Shop x={x} y={y} s={0.8} />
          <Verified x={x + 92} y={y - 8} s={0.7} />
        </g>
      ))}
    </Scene>
  );
}

/** Valider sur le téléphone : le code affiché à l'écran se tape sur le téléphone, la Sentinelle confirme. */
export function SceneValidation({ className }: { className?: string }) {
  return (
    <Scene w={560} h={360} className={className} title="Une action sensible se valide sur le téléphone" desc="Un artisan publie un nouveau RIB : il tape sur son téléphone le code affiché sur l'ordinateur. La Sentinelle tient une coche verte : c'est validé.">
      <Cells x={36} y={26} n={3} />
      <Ground x={30} y={318} w={500} />
      <Laptop x={40} y={196} s={0.95} />
      <Rib ok x={66} y={226} s={0.85} />
      <Person role="artisan" skin={3} x={244} y={198} s={1} />
      <Phone code ok x={330} y={168} s={0.95} />
      <Sentinelle mood="ok" x={410} y={186} s={1} />
      <Invoice x={460} y={30} s={0.55} />
    </Scene>
  );
}

/** Connecteurs : vos outils (factures, logiciel RH, gestion) envoient leurs informations, la Sentinelle veille. */
export function SceneConnecteurs({ className }: { className?: string }) {
  return (
    <Scene w={560} h={360} className={className} title="Vos outils envoient leurs informations à Sentinelle" desc="Une facture, un ordinateur de gestion et un bâtiment de bureaux envoient leurs informations à la Sentinelle, qui veille et ne signale que ce qui demande votre attention.">
      <Cells x={36} y={24} n={3} />
      <Ground x={30} y={318} w={500} />
      <Invoice x={60} y={80} s={0.8} />
      <Laptop x={30} y={200} s={0.75} />
      <Office x={200} y={176} s={1.05} />
      <Arrow from={[140, 140]} to={[372, 190]} color={P.blueMid} />
      <Arrow from={[190, 250]} to={[370, 240]} color={P.blueMid} />
      <Arrow from={[310, 210]} to={[372, 222]} color={P.blueMid} />
      <Sentinelle mood="veille" x={392} y={186} s={1.05} />
      <Mail ok x={410} y={60} s={0.9} />
    </Scene>
  );
}

/** Observatoire : le déroulé d'une arnaque (message pressant, nouveau RIB) stoppé avant le virement. */
export function SceneArnaque({ className }: { className?: string }) {
  return (
    <Scene w={560} h={360} className={className} title="Une arnaque arrêtée avant le virement" desc="Un message pressant arrive avec une facture dont le RIB a changé. Le dirigeant est au téléphone. La Sentinelle lève son fanion avant que le virement parte.">
      <Ground x={30} y={318} w={500} />
      <Mail alert x={40} y={50} s={1} />
      <Bubble text="C'est urgent !" w={140} x={36} y={140} />
      <Invoice alert x={210} y={52} s={0.9} />
      <Person role="dirigeante" skin={0} x={180} y={198} s={1} />
      <Phone x={290} y={200} s={0.8} />
      <Sentinelle mood="alerte" x={392} y={186} s={1.05} />
      <Rib alert x={400} y={60} s={0.8} />
    </Scene>
  );
}

/** Questions : une personne se pose une question, la Sentinelle répond. */
export function SceneQuestions({ className }: { className?: string }) {
  return (
    <Scene w={560} h={360} className={className} title="Vos questions, nos réponses" desc="Un comptable se pose une question. La Sentinelle, à côté, a la réponse.">
      <Cells x={460} y={24} n={3} />
      <Ground x={30} y={318} w={500} />
      <Person role="comptable" skin={2} x={110} y={198} s={1.05} />
      <Bubble text="Qui paie ?" w={130} x={80} y={110} />
      <Sentinelle mood="ok" x={330} y={186} s={1.05} />
      <Bubble text="Pas vous." tone="ok" w={120} tail="right" x={300} y={100} />
    </Scene>
  );
}

/** Guides : au moindre doute, on rappelle sur le numéro qu'on connaît déjà. */
export function SceneGuide({ className }: { className?: string }) {
  return (
    <Scene w={560} h={360} className={className} title="Au moindre doute, rappelez sur le numéro connu" desc="Une commerçante a reçu un message suspect. Elle rappelle son fournisseur sur le numéro qu'elle connaît déjà. La Sentinelle est à ses côtés.">
      <Ground x={30} y={318} w={500} />
      <Mail alert x={50} y={60} s={1} />
      <Person role="commercante" skin={3} x={150} y={198} s={1.05} />
      <Phone x={260} y={190} s={0.85} />
      <Bubble text="Je vous rappelle" w={160} x={190} y={110} />
      <Sentinelle mood="veille" x={392} y={186} s={1.05} />
    </Scene>
  );
}

/** La lettre mensuelle : chaque mois, les bons réflexes arrivent dans votre boîte. */
export function SceneLettre({ className }: { className?: string }) {
  return (
    <Scene w={560} h={360} className={className} title="Les bons réflexes, chaque mois dans votre boîte" desc="La Sentinelle tend un mail vérifié à un artisan.">
      <Cells x={40} y={24} n={3} />
      <Ground x={30} y={318} w={500} />
      <Person role="artisan" skin={1} x={120} y={198} s={1.05} />
      <Mail ok x={250} y={150} s={1} />
      <Sentinelle mood="veille" x={392} y={186} s={1.05} />
    </Scene>
  );
}

/** Nouveautés : le produit avance, la Sentinelle valide ce qui est livré. */
export function SceneNouveautes({ className }: { className?: string }) {
  return (
    <Scene w={560} h={360} className={className} title="Sentinelle avance" desc="Des alvéoles s'empilent comme les nouveautés livrées. La Sentinelle tient une coche verte.">
      <Ground x={30} y={318} w={500} />
      {([[90, 250], [130, 250], [170, 250], [110, 216], [150, 216], [130, 182]] as const).map(([x, y], i) => (
        <polygon key={i} transform={`translate(${x} ${y})`} points="20,0 40,11 40,34 20,45 0,34 0,11" fill={i === 5 ? P.beacon : i % 2 ? P.skyMid : P.white} stroke={P.night} strokeWidth={2} strokeLinejoin="round" />
      ))}
      <Sentinelle mood="ok" x={300} y={186} s={1.05} />
      <Verified x={460} y={60} s={1} />
    </Scene>
  );
}

/** L'équipe : plusieurs profils de TPE, et la Sentinelle avec eux. */
export function SceneEquipe({ className }: { className?: string }) {
  return (
    <Scene w={560} h={360} className={className} title="Pour toutes les petites entreprises" desc="Une commerçante, un artisan, une dirigeante et un comptable, côte à côte avec la Sentinelle.">
      <Cells x={470} y={24} n={3} />
      <Ground x={20} y={318} w={520} />
      <Person role="commercante" skin={1} x={20} y={198} s={1} />
      <Person role="artisan" skin={3} x={120} y={198} s={1} />
      <Sentinelle mood="veille" x={226} y={196} s={0.95} />
      <Person role="dirigeante" skin={2} x={340} y={198} s={1} />
      <Person role="comptable" skin={0} x={440} y={198} s={1} />
    </Scene>
  );
}

/** Accessibilité : tout le monde lit Sentinelle, au clavier comme à la souris. */
export function SceneAccessibilite({ className }: { className?: string }) {
  return (
    <Scene w={560} h={360} className={className} title="Un site lisible par tous" desc="Un banquier lit une page sur son ordinateur, au clavier. La Sentinelle valide d'une coche.">
      <Ground x={30} y={318} w={500} />
      <Laptop x={150} y={196} s={0.95} />
      <Person role="banquier" skin={2} x={40} y={198} s={1} />
      <Sentinelle mood="ok" x={392} y={186} s={1.05} />
    </Scene>
  );
}

/** Confidentialité : le dossier presque vide, fermé à clé ; la Sentinelle veille dessus. */
export function SceneConfidentialite({ className }: { className?: string }) {
  return (
    <Scene w={560} h={360} className={className} title="Vos données, gardées au minimum" desc="Un comptable à côté d'un dossier presque vide fermé par un cadenas. La Sentinelle tient une coche verte : les données sont protégées.">
      <Cells x={460} y={24} n={3} />
      <Ground x={30} y={318} w={500} />
      <Person role="comptable" skin={1} x={50} y={198} s={1} />
      <Folder x={170} y={230} s={1.12} />
      <Padlock x={198} y={150} s={0.86} />
      <Sentinelle mood="ok" x={370} y={186} s={1.05} />
    </Scene>
  );
}

/** Mentions légales : qui édite le service, dans quel cadre. */
export function SceneMentionsLegales({ className }: { className?: string }) {
  return (
    <Scene w={560} h={360} className={className} title="Qui édite Sentinelle" desc="Un immeuble de bureaux, une balance et un document : le cadre légal du service. La Sentinelle veille à côté.">
      <Cells x={40} y={24} n={3} />
      <Ground x={30} y={318} w={500} />
      <Office x={50} y={176} s={1.05} />
      <Scale x={190} y={218} s={1} />
      <Invoice x={232} y={60} s={0.8} />
      <Sentinelle mood="veille" x={392} y={186} s={1.05} />
    </Scene>
  );
}
