import { Bank, Label, Link, P, Scene, Shop, Verified } from "@/components/illustrations/kit";

/**
 * Schéma « effet réseau » de la page Partenaires, au style du kit d'illustration.
 * Au centre, votre banque ou votre cabinet équipe six entreprises clientes (traits pleins) ;
 * une fois reliées, elles se confirment entre elles un changement de RIB ou un mail douteux (pointillés).
 * `dark` est conservé pour compatibilité (sans effet).
 */
export function NetworkArt({ className }: { dark?: boolean; className?: string }) {
  const c = { x: 200, y: 196 };
  const clients = [30, 90, 150, 210, 270, 330].map((a) => {
    const t = (a * Math.PI) / 180;
    return { x: c.x + 142 * Math.cos(t), y: c.y + 142 * Math.sin(t) };
  });
  return (
    <Scene
      w={400}
      h={470}
      className={className}
      title="Votre structure équipe ses clients, reliés entre eux"
      desc="Au centre, votre cabinet ou votre banque équipe six entreprises clientes, chacune vérifiée. Les clients sont aussi reliés entre eux : ils se confirment mutuellement un changement de RIB."
    >
      {/* Les clients reliés entre eux : l'effet réseau */}
      {clients.map((p, i) => {
        const q = clients[(i + 1) % clients.length];
        return <Link key={`r${i}`} from={[p.x, p.y]} to={[q.x, q.y]} dashed color={P.blueMid} />;
      })}
      {/* Le partenaire équipe chaque client */}
      {clients.map((p, i) => <Link key={`s${i}`} from={[c.x, c.y]} to={[p.x, p.y]} />)}
      {/* Le fond sous la banque : les traits s'arrêtent à son bord */}
      <rect x={c.x - 49} y={c.y - 42} width={98} height={83} fill={P.sky} />
      <Bank x={c.x - 49} y={c.y - 42} s={0.7} />
      {clients.map((p, i) => (
        <g key={`c${i}`}>
          <Shop x={p.x - 34} y={p.y - 32} s={0.48} />
          <Verified x={p.x + 22} y={p.y - 42} s={0.5} />
        </g>
      ))}

      {/* Légende */}
      <Link from={[40, 406]} to={[80, 406]} />
      <Label x={92} y={412} anchor="start" size={16} weight={500}>vous équipez</Label>
      <Link from={[40, 440]} to={[80, 440]} dashed color={P.blueMid} />
      <Label x={92} y={446} anchor="start" size={16} weight={500}>ils se confirment entre eux</Label>
    </Scene>
  );
}
