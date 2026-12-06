"use client";

import type { ReactNode } from "react";
import { FlickeringGrid } from "@/components/ui/flickering-grid";
import { AnimatedGridPattern } from "@/components/ui/animated-grid-pattern";
import { DotPattern } from "@/components/ui/dot-pattern";
import { Particles } from "@/components/ui/particles";
import { RetroGrid } from "@/components/ui/retro-grid";
import { Ripple } from "@/components/ui/ripple";
import { BackgroundBeams } from "@/components/ui/background-beams";
import { Boxes } from "@/components/ui/background-boxes";
import { Spotlight } from "@/components/ui/spotlight-new";
import Threads from "@/components/Threads";

const SAMPLES: { n: number; lib: string; name: string; bg: ReactNode }[] = [
  { n: 1, lib: "Magic UI", name: "Flickering Grid (actuel)", bg: <FlickeringGrid className="absolute inset-0" squareSize={4} gridGap={7} color="#5a8ae9" maxOpacity={0.3} flickerChance={0.08} /> },
  { n: 2, lib: "Magic UI", name: "Particles", bg: <Particles className="absolute inset-0" quantity={90} color="#8aaef1" size={0.6} /> },
  { n: 3, lib: "Magic UI", name: "Animated Grid Pattern", bg: <AnimatedGridPattern className="absolute inset-0 fill-white/5 stroke-white/10" numSquares={24} maxOpacity={0.15} duration={3} /> },
  { n: 4, lib: "Magic UI", name: "Dot Pattern", bg: <DotPattern className="absolute inset-0 fill-white/15" /> },
  { n: 5, lib: "Magic UI", name: "Retro Grid", bg: <RetroGrid className="absolute inset-0" lightLineColor="#5a8ae9" darkLineColor="#5a8ae9" opacity={0.35} /> },
  { n: 6, lib: "Magic UI", name: "Ripple", bg: <Ripple mainCircleSize={160} mainCircleOpacity={0.18} numCircles={6} /> },
  { n: 7, lib: "Aceternity UI", name: "Background Beams", bg: <BackgroundBeams /> },
  { n: 8, lib: "Aceternity UI", name: "Spotlight", bg: <Spotlight /> },
  { n: 9, lib: "Aceternity UI", name: "Background Boxes", bg: <div className="absolute inset-0 overflow-hidden opacity-40"><Boxes /></div> },
  { n: 10, lib: "React Bits", name: "Threads", bg: <div className="absolute inset-0"><Threads color={[0.55, 0.68, 0.95]} amplitude={1} distance={0} enableMouseInteraction /></div> },
];

export function BackgroundSamples() {
  return (
    <div className="mt-10 grid gap-6 md:grid-cols-2">
      {SAMPLES.map((s) => (
        <figure key={s.n}>
          <div className="relative h-72 overflow-hidden rounded-xl bg-brand-900 text-white">
            {s.bg}
            <div className="pointer-events-none relative z-10 flex h-full flex-col justify-center px-8">
              <p className="text-xs font-semibold text-brand-200">Anti-fraude pour les TPE et PME</p>
              <p className="mt-2 text-3xl font-semibold leading-tight tracking-tight">Sachez à qui vous parlez <span className="text-brand-300">et qui vous payez.</span></p>
            </div>
          </div>
          <figcaption className="mt-2 flex items-baseline gap-2 text-sm">
            <span className="font-semibold text-slate-900">{s.n}. {s.name}</span>
            <span className="text-slate-500">{s.lib}</span>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
