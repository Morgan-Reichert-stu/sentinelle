import { Label, Laptop, Mail, NumberCell, P, Padlock, Phone, Scene, Verified } from "@/components/illustrations/kit";

/**
 * Schéma « protections en couches » de la page Sécurité, au style du kit d'illustration :
 * quatre alvéoles emboîtées (aplats alternés, contour Nuit) autour de votre espace (le cadenas),
 * puis la légende, chaque protection avec son objet : 1. adresse professionnelle (mail vérifié),
 * 2. double authentification (code sur le téléphone), 3. appareil reconnu, 4. validation sur le téléphone.
 * Disposition verticale : lisible à 390 px de large. `dark` est conservé pour compatibilité (sans effet).
 */

const LAYERS = ["Adresse professionnelle", "Double authentification", "Appareil reconnu", "Validation sur le téléphone"];

/** Points d'une alvéole « pointe en haut », comme celle du logo. */
function hex(cx: number, cy: number, r: number) {
  return [-90, -30, 30, 90, 150, 210]
    .map((a) => {
      const t = (a * Math.PI) / 180;
      return `${(cx + r * Math.cos(t)).toFixed(1)},${(cy + r * Math.sin(t)).toFixed(1)}`;
    })
    .join(" ");
}

export function SecurityLayersArt({ className }: { dark?: boolean; className?: string }) {
  const cx = 220;
  const cy = 174;
  const radii = [158, 122, 86, 50];
  const mids = [140, 104, 68, 35]; // milieu de chaque couche, sur l'axe horizontal
  const fills = [P.white, P.skyMid, P.white, P.skyMid];
  const rowY = (i: number) => 374 + i * 54;
  return (
    <Scene
      w={440}
      h={652}
      className={className}
      title="Quatre protections autour de votre espace"
      desc={`Quatre protections emboîtées gardent l'entrée de votre espace : ${LAYERS.map((l, i) => `${i + 1}. ${l}`).join(", ")}.`}
    >
      {radii.map((r, i) => (
        <polygon key={r} points={hex(cx, cy, r)} fill={fills[i]} stroke={P.night} strokeWidth={2} strokeLinejoin="round" />
      ))}
      <Padlock x={cx - 17.5} y={cy - 22} s={0.5} />
      {/* Le numéro de chaque couche, posé dans la couche (côté droit, sur l'axe horizontal) */}
      {mids.map((m, i) => (
        <NumberCell key={m} n={i + 1} x={cx + 0.866 * m - 11} y={cy - 13} s={0.62} />
      ))}

      {/* Légende : chaque protection et son objet */}
      {LAYERS.map((l, i) => (
        <g key={l}>
          <NumberCell n={i + 1} x={28} y={rowY(i) - 17} s={0.82} />
          <Label x={72} y={rowY(i) + 6} anchor="start" size={16}>{l}</Label>
        </g>
      ))}
      <Mail ok x={360} y={rowY(0) - 16} s={0.4} />
      <Phone code x={370} y={rowY(1) - 22} s={0.36} />
      <g>
        <Laptop x={352} y={rowY(2) - 16} s={0.3} />
        <Verified x={398} y={rowY(2) - 24} s={0.5} />
      </g>
      <Phone code ok x={370} y={rowY(3) - 22} s={0.36} />
      <Padlock x={32} y={rowY(4) - 18} s={0.42} />
      <Label x={72} y={rowY(4) + 6} anchor="start" size={16}>Votre espace</Label>
    </Scene>
  );
}
