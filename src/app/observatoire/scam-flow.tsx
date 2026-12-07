import { Arrow, Bank, Label, Link, Mail, NumberCell, P, Rib, Scene, Sentinelle, Timer } from "@/components/illustrations/kit";

/**
 * Le déroulé type d'une arnaque au virement, au style du kit d'illustration, et le moment où Sentinelle intervient :
 * message → urgence → nouveau RIB → [la Sentinelle vérifie et alerte] → virement.
 * Deux dispositions : en ligne à partir de 640 px, en colonne sur téléphone (une seule est affichée, donc lue).
 * `dark` est conservé pour compatibilité (sans effet).
 */
const TITLE = "Le déroulé type d'une arnaque au virement";
const DESC =
  "1. Un message crédible. 2. L'urgence, le secret. 3. Un nouveau RIB. Sentinelle vérifie et alerte avant le paiement. 4. Le virement part. Ici, l'escroc ne pirate rien : il convainc.";

function Wide() {
  const steps = [
    { x: 80, n: 1, l1: "Un message", l2: "crédible" },
    { x: 220, n: 2, l1: "L'urgence,", l2: "le secret" },
    { x: 360, n: 3, l1: "Un nouveau", l2: "RIB" },
    { x: 650, n: 4, l1: "Le virement", l2: "part" },
  ];
  return (
    <Scene w={720} h={350} title={TITLE} desc={DESC} className="hidden h-auto w-full sm:block">
      <Mail x={32} y={112} s={1} />
      <Arrow from={[138, 144]} to={[178, 144]} />
      <Timer x={185} y={100} s={1} />
      <Arrow from={[264, 144]} to={[304, 144]} />
      <Rib x={311} y={114} s={0.9} />
      <Arrow from={[418, 144]} to={[450, 144]} />
      <Sentinelle mood="alerte" x={456} y={82} s={0.84} />
      <Link from={[548, 144]} to={[588, 144]} dashed color={P.blueMid} />
      <Bank x={594} y={102} s={0.8} />
      <Label x={500} y={34} size={18}>Sentinelle vérifie et alerte</Label>
      <Label x={500} y={56} size={17} weight={500}>avant le paiement</Label>
      {steps.map((s) => (
        <g key={s.x}>
          <NumberCell n={s.n} x={s.x - 14} y={204} s={0.78} />
          <Label x={s.x} y={266} size={18}>{s.l1}</Label>
          <Label x={s.x} y={288} size={17} weight={500}>{s.l2}</Label>
        </g>
      ))}
      <Label x={360} y={332} size={17} weight={500}>Ici, l&apos;escroc ne pirate rien : il convainc.</Label>
    </Scene>
  );
}

function Tall() {
  const rows: { y: number; n?: number; l1: string; l2: string; l3?: string }[] = [
    { y: 34, n: 1, l1: "Un message", l2: "crédible" },
    { y: 150, n: 2, l1: "L'urgence,", l2: "le secret" },
    { y: 262, n: 3, l1: "Un nouveau", l2: "RIB" },
    { y: 372, l1: "Sentinelle vérifie", l2: "et alerte avant", l3: "le paiement" },
    { y: 518, n: 4, l1: "Le virement", l2: "part" },
  ];
  return (
    <Scene w={360} h={640} title={TITLE} desc={DESC} className="h-auto w-full sm:hidden">
      <Mail x={24} y={22} s={0.9} />
      <Arrow from={[68, 94]} to={[68, 116]} />
      <Timer x={33} y={118} s={0.86} />
      <Arrow from={[68, 206]} to={[68, 230]} />
      <Rib x={18} y={236} s={0.9} />
      <Arrow from={[68, 306]} to={[68, 330]} />
      <Sentinelle mood="alerte" x={26} y={340} s={0.74} />
      <Link from={[68, 440]} to={[68, 472]} dashed color={P.blueMid} />
      <Bank x={20} y={478} s={0.7} />
      {rows.map((r) => (
        <g key={r.y}>
          {r.n && <NumberCell n={r.n} x={150} y={r.y + 10} s={0.72} />}
          <Label x={r.n ? 186 : 150} y={r.y + 30} anchor="start" size={17}>{r.l1}</Label>
          <Label x={r.n ? 186 : 150} y={r.y + 52} anchor="start" size={16} weight={500}>{r.l2}</Label>
          {r.l3 && <Label x={150} y={r.y + 74} anchor="start" size={16} weight={500}>{r.l3}</Label>}
        </g>
      ))}
      <Label x={180} y={612} size={15} weight={500}>L&apos;escroc ne pirate rien : il convainc.</Label>
    </Scene>
  );
}

export function ScamFlowArt({ className = "w-full" }: { dark?: boolean; className?: string }) {
  return (
    <div className={className}>
      <Wide />
      <Tall />
    </div>
  );
}
