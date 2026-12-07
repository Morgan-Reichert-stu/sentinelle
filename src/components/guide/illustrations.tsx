import type { GuideExample } from "@/core/guide/situations";

/**
 * Schémas au trait des pages du guide « Que faire si… ? » (fond bleu nuit de l'en-tête).
 * Trait blanc 1,5 px, alvéoles du logo, une seule touche Balise : le point qui demande l'attention.
 * Ils expliquent, ils ne décorent pas ; le texte équivalent est toujours présent dans la page.
 */

const W = { fill: "none", stroke: "#ffffff", strokeWidth: 1.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
const SOFT = { ...W, strokeOpacity: 0.55 };
const BEACON = "#f08a24";
const NIGHT = "#0d2556";

/** Alvéole du logo centrée en (x, y), de rayon r. */
function hexPoints(x: number, y: number, r: number) {
  const h = r * 0.866;
  return `${x},${y - r} ${x + h},${y - r / 2} ${x + h},${y + r / 2} ${x},${y + r} ${x - h},${y + r / 2} ${x - h},${y - r / 2}`;
}

/**
 * /guide : le réflexe qui arrête presque toutes les arnaques.
 * Le message suspect donne un numéro : on ne l'utilise pas. On rappelle le numéro déjà connu.
 */
export function CallbackArt() {
  return (
    <svg viewBox="0 0 440 290" className="h-auto w-[25rem] text-[13px]" fill="#ffffff">
      {/* Le message reçu */}
      <g {...W}>
        <rect x="20" y="106" width="104" height="72" rx="8" />
        <path d="M20 114l52 34 52-34" />
      </g>
      <text x="72" y="202" textAnchor="middle" fontWeight={600}>Un message</text>
      <text x="72" y="220" textAnchor="middle" fillOpacity={0.8}>vous presse</text>

      {/* Chemin 1 : le numéro donné dans le message (barré) */}
      <path d="M132 124 C180 96 210 74 262 70" {...SOFT} strokeDasharray="5 6" />
      <g {...SOFT}>
        <rect x="270" y="40" width="150" height="58" rx="10" />
        <path d="M392 62l14 14M406 62l-14 14" strokeOpacity={0.9} />
      </g>
      <text x="284" y="64" fillOpacity={0.85}>Le numéro</text>
      <text x="284" y="82" fillOpacity={0.85}>du message</text>

      {/* Chemin 2 : le numéro que vous connaissiez déjà */}
      <path d="M132 160 C180 190 210 214 262 218" {...W} />
      <path d="M254 212l8 6-9 5" {...W} />
      <g {...W}>
        <rect x="270" y="186" width="150" height="64" rx="10" />
      </g>
      <polygon points={hexPoints(398, 202, 11)} fill={BEACON} stroke={BEACON} strokeWidth={1.5} strokeLinejoin="round" />
      <path d="M393 202l4 4 6-7" fill="none" stroke={NIGHT} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
      <text x="284" y="212" fontWeight={600}>Le numéro</text>
      <text x="284" y="230" fontWeight={600}>que vous connaissez</text>

      <text x="270" y="276" fillOpacity={0.8}>Rappelez toujours ici</text>
    </svg>
  );
}

/** Points du cadre où se trouvent les indices, selon le type de message (dans l'ordre des indices). */
const ANCHORS: Record<GuideExample["kind"], [number, number][]> = {
  email: [[70, 58], [118, 96], [140, 132], [96, 168]],
  sms: [[100, 34], [120, 88], [112, 150], [104, 196]],
  call: [[100, 112], [96, 176], [112, 204], [100, 226]],
  website: [[96, 70], [120, 116], [104, 150], [92, 188]],
};

function Frame({ kind }: { kind: GuideExample["kind"] }) {
  if (kind === "email")
    return (
      <g {...W}>
        <rect x="22" y="34" width="150" height="196" rx="8" />
        <path d="M22 76h150" />
        <path d="M36 52h70M36 64h40" {...SOFT} />
        <path d="M36 96h112M36 114h90M36 132h120M36 150h70M36 168h96M36 186h60" {...SOFT} />
      </g>
    );
  if (kind === "website")
    return (
      <g {...W}>
        <rect x="22" y="40" width="150" height="190" rx="8" />
        <path d="M22 84h150" />
        <rect x="52" y="62" width="108" height="14" rx="7" />
        <path d="M34 56h0M42 56h0M50 56h0" strokeWidth={4} />
        <path d="M36 104h80M36 116h104M36 134h60" {...SOFT} />
        <rect x="36" y="150" width="122" height="14" rx="3" {...SOFT} />
        <rect x="36" y="180" width="70" height="18" rx="9" />
      </g>
    );
  if (kind === "call")
    return (
      <g {...W}>
        <rect x="50" y="22" width="100" height="220" rx="16" />
        <path d="M86 36h28" />
        <path d="M88 100c0 14 10 26 24 30l6-7-8-7-5 3c-4-2-8-6-10-10l3-5-7-8z" />
        <path d="M118 94a14 14 0 0 1 12 12M118 84a24 24 0 0 1 22 22" {...SOFT} />
        <path d="M70 176h60M70 204h60M70 226h40" {...SOFT} />
      </g>
    );
  return (
    <g {...W}>
      <rect x="50" y="22" width="100" height="220" rx="16" />
      <path d="M86 36h28" />
      <rect x="62" y="64" width="76" height="52" rx="10" />
      <path d="M72 82h52M72 96h36" {...SOFT} />
      <rect x="62" y="130" width="76" height="44" rx="10" />
      <path d="M72 148h48M72 160h30" {...SOFT} />
      <path d="M72 196h56" {...SOFT} />
    </g>
  );
}

/**
 * /guide/[situation] : où regarder dans le message. Le cadre (mail, SMS, appel, site) et
 * les indices numérotés de la fiche, reliés à l'endroit où ils apparaissent.
 * Le premier indice porte la touche Balise. Texte équivalent : la section « Les indices ».
 */
export function CluesArt({ example }: { example: GuideExample }) {
  const flags = example.flags.slice(0, 4);
  const anchors = ANCHORS[example.kind];
  const top = 132 - ((flags.length - 1) * 58) / 2;
  return (
    <svg viewBox="0 0 440 264" className="h-auto w-[25rem] text-[13px]" fill="#ffffff">
      <Frame kind={example.kind} />
      {flags.map((f, i) => {
        const [ax, ay] = anchors[i] ?? anchors[anchors.length - 1];
        const y = top + i * 58;
        const first = i === 0;
        return (
          <g key={f.n}>
            <path d={`M${ax} ${ay} C${ax + 60} ${ay} 170 ${y} 200 ${y}`} {...SOFT} strokeDasharray="3 4" />
            <circle cx={ax} cy={ay} r={3} fill={first ? BEACON : "#ffffff"} />
            <polygon points={hexPoints(214, y, 13)} fill={first ? BEACON : NIGHT} stroke={first ? BEACON : "#ffffff"} strokeWidth={1.5} strokeLinejoin="round" />
            <text x="214" y={y + 4.5} textAnchor="middle" fontWeight={700} fill={first ? NIGHT : "#ffffff"}>{f.n}</text>
            <text x="236" y={y + 4.5} fontWeight={first ? 600 : 500}>{f.title}</text>
          </g>
        );
      })}
    </svg>
  );
}
