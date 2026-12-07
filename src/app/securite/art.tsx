import { Label, Laptop, Mail, NumberCell, P, Padlock, Phone, Scene, Verified } from "@/components/illustrations/kit";

/**
 * Schéma « protections en couches » de la page Sécurité, au style du kit d'illustration :
 * quatre alvéoles emboîtées (aplats alternés, contour Nuit) autour de votre espace (le cadenas), chaque couche numérotée
 * sur son propre anneau, et la légende avec l'objet de chaque protection :
 * 1. adresse professionnelle (mail vérifié), 2. double authentification (code à 6 chiffres),
 * 3. appareil reconnu (ordinateur vérifié), 4. validation sur le téléphone (code à 2 chiffres, validé).
 * Large (≥ 768 px) : alvéoles à gauche, légende à droite. Étroit : même dessin, en colonne et compact.
 * Sans fond. `dark` est conservé pour compatibilité (sans effet).
 */

const LAYERS = ["Adresse professionnelle", "Double authentification", "Appareil reconnu", "Validation sur le téléphone"];
const TITLE = "Quatre protections autour de votre espace";
const DESC = `Quatre protections emboîtées gardent l'entrée de votre espace : ${LAYERS.map((l, i) => `${i + 1}. ${l}`).join(", ")}.`;
const FILLS = [P.white, P.skyMid, P.white, P.skyMid];
const ANGLES = [-90, -30, 30, 150]; // chaque numéro sur son anneau, à un endroit différent

/** Points d'une alvéole « pointe en haut », comme celle du logo. */
function hex(cx: number, cy: number, r: number) {
  return [-90, -30, 30, 90, 150, 210]
    .map((a) => {
      const t = (a * Math.PI) / 180;
      return `${(cx + r * Math.cos(t)).toFixed(1)},${(cy + r * Math.sin(t)).toFixed(1)}`;
    })
    .join(" ");
}

/** Les alvéoles emboîtées, le cadenas au centre, un numéro par anneau. `mids` : rayon du milieu de chaque anneau. */
function Layers({ cx, cy, radii, mids, lock, cell }: { cx: number; cy: number; radii: number[]; mids: number[]; lock: number; cell: number }) {
  return (
    <g>
      {radii.map((r, i) => <polygon key={r} points={hex(cx, cy, r)} fill={FILLS[i]} stroke={P.night} strokeWidth={2} strokeLinejoin="round" />)}
      <Padlock x={cx - 35 * lock} y={cy - 43 * lock} s={lock} />
      {mids.map((m, i) => {
        const t = (ANGLES[i] * Math.PI) / 180;
        return <NumberCell key={m} n={i + 1} x={cx + m * Math.cos(t) - 18 * cell} y={cy + m * Math.sin(t) - 21 * cell} s={cell} />;
      })}
    </g>
  );
}

/** L'objet de chaque protection (boîte de 64 × 50). */
function LegendIcon({ i, x, y, s = 1 }: { i: number; x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {i === 0 && <Mail ok x={4} y={10} s={0.55} />}
      {i === 1 && <Phone screen="code6" x={18} y={-6} s={0.5} />}
      {i === 2 && <><Laptop x={0} y={14} s={0.28} /><Verified x={42} y={2} s={0.5} /></>}
      {i === 3 && <Phone code ok x={18} y={-6} s={0.5} />}
      {i === 4 && <Padlock x={16} y={-2} s={0.5} />}
    </g>
  );
}

const ROWS = [...LAYERS, "Votre espace"];

function Wide() {
  return (
    <Scene w={900} h={380} title={TITLE} desc={DESC} className="hidden h-auto w-full md:block">
      <Layers cx={190} cy={190} radii={[172, 136, 100, 64]} mids={[154, 118, 82, 45]} lock={0.5} cell={0.72} />
      {ROWS.map((l, i) => {
        const y = 58 + i * 66;
        return (
          <g key={l}>
            {i < 4 ? <NumberCell n={i + 1} x={420} y={y - 19} s={0.9} /> : null}
            <LegendIcon i={i} x={476} y={y - 25} />
            <Label x={560} y={y + 7} anchor="start" size={21} weight={i < 4 ? 600 : 700}>{l}</Label>
          </g>
        );
      })}
    </Scene>
  );
}

function Tall() {
  return (
    <Scene w={440} h={500} title={TITLE} desc={DESC} className="mx-auto h-auto w-full max-w-md md:hidden">
      <Layers cx={220} cy={140} radii={[130, 102, 74, 46]} mids={[116, 88, 60, 32]} lock={0.4} cell={0.62} />
      {ROWS.map((l, i) => {
        const y = 306 + i * 44;
        return (
          <g key={l}>
            {i < 4 ? <NumberCell n={i + 1} x={20} y={y - 15} s={0.72} /> : null}
            <LegendIcon i={i} x={62} y={y - 20} s={0.8} />
            <Label x={128} y={y + 6} anchor="start" size={18} weight={i < 4 ? 600 : 700}>{l}</Label>
          </g>
        );
      })}
    </Scene>
  );
}

/**
 * `className` est volontairement ignoré pour la largeur : la page passe encore « max-w-md », trop étroit pour la version
 * horizontale. Le schéma gère sa propre largeur (pleine largeur en ligne, max-w-md en colonne).
 */
export function SecurityLayersArt(props: { dark?: boolean; className?: string }) {
  void props;
  return (
    <div className="mt-10 w-full">
      <Wide />
      <Tall />
    </div>
  );
}
