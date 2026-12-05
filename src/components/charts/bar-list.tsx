/** Barres horizontales triées (une seule série) : valeur au bout de la barre, survol qui met en avant. */
export function BarList({ items, color = "#1a56cf", label }: { items: { name: string; value: number }[]; color?: string; label: string }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className="space-y-2.5" aria-label={label}>
      {items.map((i) => (
        <li key={i.name} className="group" title={`${i.name} : ${i.value}`}>
          <div className="mb-1 flex justify-between text-sm">
            <span className="text-foreground">{i.name}</span>
            <span className="font-semibold tabular-nums text-foreground">{i.value}</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-r-full bg-surface-2">
            <div className="h-full rounded-r-full transition-opacity group-hover:opacity-80" style={{ width: `${(i.value / max) * 100}%`, background: color }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
