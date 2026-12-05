"use client";

import { motion, useReducedMotion } from "motion/react";

/** Jauge circulaire du score de risque (animée, respecte « réduire les animations »). */
export function ScoreRing({ score, color, size = "md", label }: { score: number; color: string; size?: "md" | "xl"; label?: string }) {
  const reduce = useReducedMotion();
  const r = 18;
  const c = 2 * Math.PI * r;
  return (
    <div className={size === "xl" ? "relative size-28 shrink-0" : "relative size-12 shrink-0"} role="img" aria-label={label ?? `Score de risque : ${score} sur 100`}>
      <svg viewBox="0 0 44 44" className={size === "xl" ? "size-28 -rotate-90" : "size-12 -rotate-90"}>
        <circle cx="22" cy="22" r={r} fill="none" stroke="currentColor" strokeOpacity={0.15} strokeWidth="4" />
        <motion.circle
          cx="22"
          cy="22"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: reduce ? c * (1 - score / 100) : c }}
          animate={{ strokeDashoffset: c * (1 - score / 100) }}
          transition={{ duration: 0.9, ease: "easeOut" }}
        />
      </svg>
      <span className={size === "xl" ? "absolute inset-0 flex items-center justify-center text-3xl font-semibold tabular-nums" : "absolute inset-0 flex items-center justify-center text-sm font-bold tabular-nums"}>{score}</span>
    </div>
  );
}
