import type { ReactNode } from "react";
import { Bell, Coin, Folder, Label, P, Scale, Scene, Sentinelle } from "@/components/illustrations/kit";

/**
 * Schéma « nos principes » de la page Équipe, au style du kit d'illustration :
 * la Sentinelle au centre, entourée des quatre principes qui guident chaque choix, chacun dans une alvéole
 * avec son objet (cloche, balance, dossier presque vide, pièce « 0 € »). La cloche porte la seule touche Balise.
 * `dark` est conservé pour compatibilité (sans effet).
 */

export const PRINCIPLE_LABELS = ["Alerter, pas bloquer", "Les règles jugent", "Le moins de données", "Gratuit pour l'entreprise"];

const LINES = [["Alerter,", "pas bloquer"], ["Les règles", "jugent"], ["Le moins", "de données"], ["Gratuit pour", "l'entreprise"]];

function hex(cx: number, cy: number, r: number) {
  return [-90, -30, 30, 90, 150, 210]
    .map((a) => {
      const t = (a * Math.PI) / 180;
      return `${(cx + r * Math.cos(t)).toFixed(1)},${(cy + r * Math.sin(t)).toFixed(1)}`;
    })
    .join(" ");
}

export function PrinciplesArt({ className }: { dark?: boolean; className?: string }) {
  const cells = [
    { x: 92, y: 80 },
    { x: 308, y: 80 },
    { x: 92, y: 280 },
    { x: 308, y: 280 },
  ];
  const objects: ReactNode[] = [
    <Bell key="b" alert x={-24} y={-30} s={0.7} />,
    <Scale key="s" x={-36} y={-28} s={0.6} />,
    <Folder key="f" x={-32} y={-25} s={0.64} />,
    <Coin key="c" text="0 €" x={-30} y={-30} s={0.86} />,
  ];
  return (
    <Scene
      w={400}
      h={420}
      className={className}
      title="Nos quatre principes"
      desc={`La Sentinelle, entourée de nos quatre principes : ${PRINCIPLE_LABELS.join(", ")}.`}
    >
      {cells.map((p, i) => (
        <g key={i}>
          <polygon points={hex(p.x, p.y, 54)} fill={P.white} stroke={P.night} strokeWidth={2} strokeLinejoin="round" />
          <g transform={`translate(${p.x} ${p.y})`}>{objects[i]}</g>
          <Label x={p.x} y={p.y + 82} size={16}>{LINES[i][0]}</Label>
          <Label x={p.x} y={p.y + 102} size={16}>{LINES[i][1]}</Label>
        </g>
      ))}
      <Sentinelle x={160} y={140} s={0.8} />
    </Scene>
  );
}
