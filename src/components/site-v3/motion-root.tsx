"use client";

import { MotionConfig } from "motion/react";

/** Toutes les animations (Magic UI, Aceternity) respectent le réglage « réduire les animations » du visiteur. */
export function MotionRoot({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
