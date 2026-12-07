import type { GuideExample } from "@/core/guide/situations";
import { Browser, Label, Message, NumberCell, P, Phone, Scene } from "@/components/illustrations/kit";

/**
 * Dessin des pages du guide « Que faire si… ? », au style du kit d'illustration :
 * le message d'exemple (mail, SMS, appel ou site) dessiné avec les objets du kit, et les indices numérotés
 * reliés à l'endroit où ils apparaissent. Le premier indice porte la seule touche Balise.
 * Aucune donnée lisible dans le dessin ; le texte équivalent complet est la section « Les indices » de la page.
 */

type Kind = GuideExample["kind"];

/** Le cadre de chaque type de message : position, échelle et points où se trouvent les indices (dans l'ordre). */
const FRAMES: Record<Kind, { x: number; y: number; s: number; anchors: [number, number][] }> = {
  // Message (200 × 236) : expéditeur, objet, texte, pièce jointe
  email: { x: 30, y: 40, s: 1.18, anchors: [[96, 23], [80, 77], [120, 124], [56, 210]] },
  // Téléphone (62 × 120) : première bulle, seconde bulle, bas de l'écran
  sms: { x: 104, y: 66, s: 1.9, anchors: [[27, 32], [27, 46], [35, 73], [31, 100]] },
  call: { x: 104, y: 66, s: 1.9, anchors: [[31, 38], [31, 60], [31, 88], [31, 100]] },
  // Navigateur (220 × 160) : adresse, texte, encadré, bouton
  website: { x: 24, y: 84, s: 1.16, anchors: [[130, 17], [80, 58], [110, 99], [57, 137]] },
};

function Frame({ kind }: { kind: Kind }) {
  const f = FRAMES[kind];
  if (kind === "email") return <Message x={f.x} y={f.y} s={f.s} />;
  if (kind === "website") return <Browser x={f.x} y={f.y} s={f.s} />;
  return <Phone screen={kind === "sms" ? "sms" : "call"} x={f.x} y={f.y} s={f.s} />;
}

const KIND_LABEL: Record<Kind, string> = { email: "le mail", sms: "le SMS", call: "l'appel", website: "le site" };

/**
 * /guide/[situation] : où regarder dans le message. Texte équivalent : la section « Les indices » de la page,
 * et la description de la scène (liste des indices).
 */
export function CluesArt({ example }: { example: GuideExample }) {
  const flags = example.flags.slice(0, 4);
  const f = FRAMES[example.kind];
  const gap = 68;
  const top = 184 - ((flags.length - 1) * gap) / 2;
  return (
    <Scene
      w={560}
      h={360}
      className="h-auto w-full max-w-md lg:w-[30rem] lg:max-w-none"
      title={`Où regarder dans ${KIND_LABEL[example.kind]}`}
      desc={`Les indices : ${flags.map((x) => `${x.n}. ${x.title}`).join(", ")}.`}
    >
      <Frame kind={example.kind} />
      {flags.map((flag, i) => {
        const [ax0, ay0] = f.anchors[i] ?? f.anchors[f.anchors.length - 1];
        const ax = f.x + ax0 * f.s;
        const ay = f.y + ay0 * f.s;
        const y = top + i * gap;
        const first = i === 0;
        return (
          <g key={flag.n}>
            <path className="kit-line" d={`M${ax} ${ay} C${ax + 70} ${ay} 250 ${y} 296 ${y}`} fill="none" stroke={P.night} strokeWidth={2} strokeDasharray="4 5" strokeLinecap="round" />
            <circle cx={ax} cy={ay} r={6} fill={first ? P.beacon : P.white} stroke={P.night} strokeWidth={2} />
            <NumberCell n={flag.n} tone={first ? "beacon" : "night"} x={298} y={y - 17} s={0.82} />
            <Label x={338} y={y + 6} anchor="start" size={15}>{flag.title}</Label>
          </g>
        );
      })}
    </Scene>
  );
}
