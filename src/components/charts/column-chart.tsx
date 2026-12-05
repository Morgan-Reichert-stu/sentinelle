"use client";

import { useState } from "react";

/**
 * Histogramme en colonnes (une seule série) : colonnes ≤ 24 px, extrémité
 * arrondie, ligne de base unique, grille fine, info-bulle au survol et au
 * clavier, et une vue tableau pour l'accessibilité.
 */
export function ColumnChart({ data, label, color = "#1a56cf" }: { data: { date: string; count: number }[]; label: string; color?: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 640;
  const H = 180;
  const pad = { l: 28, r: 8, t: 12, b: 24 };
  const max = Math.max(1, ...data.map((d) => d.count));
  const niceMax = max <= 4 ? 4 : Math.ceil(max / 5) * 5;
  const ticks = [0, niceMax / 2, niceMax];
  const band = (W - pad.l - pad.r) / data.length;
  const barW = Math.min(24, band - 2);
  const y = (v: number) => pad.t + (H - pad.t - pad.b) * (1 - v / niceMax);
  const fmt = (d: string) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });

  return (
    <figure className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={label}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="#e2e8f0" strokeWidth={1} />
            <text x={pad.l - 6} y={y(t) + 4} textAnchor="end" fontSize={11} fill="#64748b">{t}</text>
          </g>
        ))}
        {data.map((d, i) => {
          const x = pad.l + i * band + (band - barW) / 2;
          const h = Math.max(0, y(0) - y(d.count));
          const r = Math.min(4, h / 2);
          return (
            <g
              key={d.date}
              tabIndex={0}
              role="img"
              aria-label={`${fmt(d.date)} : ${d.count}`}
              onPointerEnter={() => setHover(i)}
              onPointerLeave={() => setHover(null)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
              className="outline-none"
            >
              <rect x={pad.l + i * band} y={pad.t} width={band} height={H - pad.t - pad.b} fill="transparent" />
              {d.count > 0 && (
                <path
                  d={`M${x},${y(0)} V${y(d.count) + r} Q${x},${y(d.count)} ${x + r},${y(d.count)} H${x + barW - r} Q${x + barW},${y(d.count)} ${x + barW},${y(d.count) + r} V${y(0)} Z`}
                  fill={color}
                  opacity={hover === null || hover === i ? 1 : 0.45}
                />
              )}
            </g>
          );
        })}
        <line x1={pad.l} x2={W - pad.r} y1={y(0)} y2={y(0)} stroke="#cbd5e1" strokeWidth={1} />
        {[0, Math.floor(data.length / 2), data.length - 1].map((i) => (
          <text key={i} x={pad.l + i * band + band / 2} y={H - 6} textAnchor="middle" fontSize={11} fill="#64748b">{fmt(data[i].date)}</text>
        ))}
      </svg>
      {hover !== null && (
        <div
          className="pointer-events-none absolute -translate-x-1/2 rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs text-white shadow-float"
          style={{ left: `${((pad.l + hover * band + band / 2) / W) * 100}%`, top: 0 }}
        >
          <span className="font-semibold">{data[hover].count}</span> <span className="opacity-75">· {fmt(data[hover].date)}</span>
        </div>
      )}
      <details className="mt-2 text-xs text-muted-foreground">
        <summary className="cursor-pointer">Voir les données</summary>
        <table className="mt-2 w-full max-w-xs">
          <tbody>
            {data.filter((d) => d.count > 0).map((d) => (
              <tr key={d.date} className="border-b"><td className="py-1">{fmt(d.date)}</td><td className="py-1 text-right tabular-nums">{d.count}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
