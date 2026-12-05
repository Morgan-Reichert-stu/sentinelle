/**
 * Graphe du réseau entre les clients d'un partenaire (SVG, rendu serveur).
 * Chaque nœud = un client actif ; chaque trait = une relation client ↔ fournisseur
 * déjà présente dans Sentinelle. Couleur du nœud = niveau de certification (+ texte).
 */
type Node = { id: string; name: string; level: number };
type Link = { from: string; to: string };

const LEVEL_FILL = ["#cbd5e1", "#7dd3fc", "#60a5fa", "#34d399", "#059669"];

export function NetworkGraph({ nodes, links }: { nodes: Node[]; links: Link[] }) {
  const W = 560, H = 320, cx = W / 2, cy = H / 2, R = Math.min(W, H) / 2 - 56;
  const pos = new Map(nodes.map((n, i) => {
    const a = (i / Math.max(1, nodes.length)) * Math.PI * 2 - Math.PI / 2;
    return [n.id, { x: cx + R * 1.35 * Math.cos(a), y: cy + R * Math.sin(a) }];
  }));
  const linked = new Set(links.flatMap((l) => [l.from, l.to]));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`${nodes.length} clients, ${links.length} relations entre eux`}>
      <title>Réseau entre vos clients</title>
      {links.map((l, i) => {
        const a = pos.get(l.from), b = pos.get(l.to);
        if (!a || !b) return null;
        return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#1a56cf" strokeOpacity={0.45} strokeWidth={2.5} strokeLinecap="round" />;
      })}
      {nodes.map((n) => {
        const p = pos.get(n.id)!;
        return (
          <g key={n.id}>
            <circle cx={p.x} cy={p.y} r={linked.has(n.id) ? 15 : 11} fill={LEVEL_FILL[n.level] ?? LEVEL_FILL[0]} stroke="#fff" strokeWidth={3} />
            <text x={p.x} y={p.y + 30} textAnchor="middle" fontSize="12" fontWeight="600" fill="#0f172a">{n.name.length > 24 ? n.name.slice(0, 22) + "…" : n.name}</text>
            <text x={p.x} y={p.y + 45} textAnchor="middle" fontSize="11" fill="#64748b">{n.level > 0 ? `Niveau ${n.level}` : "Non certifiée"}</text>
          </g>
        );
      })}
    </svg>
  );
}
