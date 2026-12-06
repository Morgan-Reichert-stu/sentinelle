"use client";

import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { FlickeringGrid } from "@/components/ui/flickering-grid";
import { AnimatedGridPattern } from "@/components/ui/animated-grid-pattern";
import { DotPattern } from "@/components/ui/dot-pattern";
import { Particles } from "@/components/ui/particles";
import { RetroGrid } from "@/components/ui/retro-grid";
import { Ripple } from "@/components/ui/ripple";
import { BackgroundBeams } from "@/components/ui/background-beams";
import { Boxes } from "@/components/ui/background-boxes";
import { Spotlight } from "@/components/ui/spotlight-new";
import { ShootingStars } from "@/components/ui/shooting-stars";
import { StarsBackground } from "@/components/ui/stars-background";
import { LightRays as MagicLightRays } from "@/components/ui/light-rays";
import Threads from "@/components/Threads";
import Aurora from "@/components/Aurora";
import Galaxy from "@/components/Galaxy";
import Iridescence from "@/components/Iridescence";
import LightRays from "@/components/LightRays";
import Lightning from "@/components/Lightning";
import Waves from "@/components/Waves";
import StarBorder from "@/components/StarBorder";
import { ShimmerButton } from "@/components/ui/shimmer-button";
import { ShinyButton } from "@/components/ui/shiny-button";
import { RainbowButton } from "@/components/ui/rainbow-button";
import { PulsatingButton } from "@/components/ui/pulsating-button";
import { InteractiveHoverButton } from "@/components/ui/interactive-hover-button";
import { RippleButton } from "@/components/ui/ripple-button";
import { Button as MovingBorderButton } from "@/components/ui/moving-border";
import { HoverBorderGradient } from "@/components/ui/hover-border-gradient";

/** Page de travail : fonds et boutons de plusieurs bibliothèques React, en direct, pour choisir. */
const full = (node: ReactNode) => <div className="absolute inset-0">{node}</div>;

const BACKGROUNDS: { lib: string; name: string; bg: ReactNode }[] = [
  { lib: "Aceternity UI", name: "Background Beams (actuel)", bg: <BackgroundBeams /> },
  { lib: "Magic UI", name: "Flickering Grid", bg: <FlickeringGrid className="absolute inset-0" squareSize={4} gridGap={7} color="#5a8ae9" maxOpacity={0.3} flickerChance={0.08} /> },
  { lib: "Magic UI", name: "Particles", bg: <Particles className="absolute inset-0" quantity={90} color="#8aaef1" size={0.6} /> },
  { lib: "Magic UI", name: "Animated Grid Pattern", bg: <AnimatedGridPattern className="absolute inset-0 fill-white/5 stroke-white/10" numSquares={24} maxOpacity={0.15} duration={3} /> },
  { lib: "Magic UI", name: "Dot Pattern", bg: <DotPattern className="absolute inset-0 fill-white/15" /> },
  { lib: "Magic UI", name: "Retro Grid", bg: <RetroGrid className="absolute inset-0" lightLineColor="#5a8ae9" darkLineColor="#5a8ae9" opacity={0.35} /> },
  { lib: "Magic UI", name: "Ripple", bg: <Ripple mainCircleSize={160} mainCircleOpacity={0.18} numCircles={6} /> },
  { lib: "Magic UI", name: "Light Rays", bg: <MagicLightRays className="absolute inset-0" /> },
  { lib: "Aceternity UI", name: "Spotlight", bg: <Spotlight /> },
  { lib: "Aceternity UI", name: "Background Boxes", bg: <div className="absolute inset-0 overflow-hidden opacity-40"><Boxes /></div> },
  { lib: "Aceternity UI", name: "Shooting Stars", bg: <><StarsBackground /><ShootingStars /></> },
  { lib: "React Bits", name: "Threads", bg: full(<Threads color={[0.55, 0.68, 0.95]} amplitude={1} distance={0} enableMouseInteraction />) },
  { lib: "React Bits", name: "Aurora", bg: full(<Aurora colorStops={["#1a56cf", "#5a8ae9", "#0d2556"]} amplitude={0.8} blend={0.5} />) },
  { lib: "React Bits", name: "Galaxy", bg: full(<Galaxy density={0.8} hueShift={210} mouseInteraction />) },
  { lib: "React Bits", name: "Iridescence", bg: full(<div className="h-full w-full opacity-40"><Iridescence color={[0.35, 0.5, 0.95]} speed={0.6} /></div>) },
  { lib: "React Bits", name: "Light Rays", bg: full(<LightRays raysOrigin="top-center" raysColor="#8aaef1" raysSpeed={1} lightSpread={0.8} rayLength={1.4} />) },
  { lib: "React Bits", name: "Lightning", bg: full(<Lightning color="#5a8ae9" />) },
  { lib: "React Bits", name: "Waves", bg: full(<Waves lineColor="rgba(138,174,241,0.25)" backgroundColor="transparent" />) },
];

const BUTTONS: { lib: string; name: string; el: ReactNode }[] = [
  { lib: "Magic UI", name: "Shimmer Button", el: <ShimmerButton background="#1546ab" className="text-sm font-medium">Essayer gratuitement</ShimmerButton> },
  { lib: "Magic UI", name: "Shiny Button", el: <ShinyButton className="bg-white">Essayer gratuitement</ShinyButton> },
  { lib: "Magic UI", name: "Rainbow Button", el: <RainbowButton>Essayer gratuitement</RainbowButton> },
  { lib: "Magic UI", name: "Pulsating Button", el: <PulsatingButton pulseColor="#5a8ae9" className="bg-brand-700">Essayer gratuitement</PulsatingButton> },
  { lib: "Magic UI", name: "Interactive Hover Button", el: <InteractiveHoverButton className="bg-white text-brand-900">Essayer gratuitement</InteractiveHoverButton> },
  { lib: "Magic UI", name: "Ripple Button", el: <RippleButton rippleColor="#5a8ae9" className="bg-white text-brand-900">Essayer gratuitement</RippleButton> },
  { lib: "Aceternity UI", name: "Moving Border", el: <MovingBorderButton borderRadius="0.5rem" className="bg-brand-900 text-sm font-medium text-white">Essayer gratuitement</MovingBorderButton> },
  { lib: "Aceternity UI", name: "Hover Border Gradient", el: <HoverBorderGradient containerClassName="rounded-md" className="flex items-center gap-2 bg-brand-900 text-sm text-white">Essayer gratuitement <ArrowRight className="h-4 w-4" /></HoverBorderGradient> },
  { lib: "React Bits", name: "Star Border", el: <StarBorder color="#8aaef1" className="text-sm">Essayer gratuitement</StarBorder> },
];

export function BackgroundSamples() {
  return (
    <>
      <h2 className="mt-10 text-xl font-semibold text-slate-900">Boutons</h2>
      <p className="mt-1 text-sm text-slate-600">Survolez et cliquez : chaque bouton a sa propre animation.</p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {BUTTONS.map((b, i) => (
          <figure key={b.name}>
            <div className="flex h-32 items-center justify-center rounded-xl bg-brand-900 px-4">{b.el}</div>
            <figcaption className="mt-2 flex items-baseline gap-2 text-sm">
              <span className="font-semibold text-slate-900">B{i + 1}. {b.name}</span>
              <span className="text-slate-500">{b.lib}</span>
            </figcaption>
          </figure>
        ))}
      </div>

      <h2 className="mt-14 text-xl font-semibold text-slate-900">Fonds</h2>
      <div className="mt-5 grid gap-6 md:grid-cols-2">
        {BACKGROUNDS.map((s, i) => (
          <figure key={s.name + s.lib}>
            <div className="relative h-72 overflow-hidden rounded-xl bg-brand-900 text-white">
              {s.bg}
              <div className="pointer-events-none relative z-10 flex h-full flex-col justify-center px-8">
                <p className="text-xs font-semibold text-brand-200">Anti-fraude pour les TPE et PME</p>
                <p className="mt-2 text-3xl font-semibold leading-tight tracking-tight">Sachez à qui vous parlez <span className="text-brand-300">et qui vous payez.</span></p>
              </div>
            </div>
            <figcaption className="mt-2 flex items-baseline gap-2 text-sm">
              <span className="font-semibold text-slate-900">F{i + 1}. {s.name}</span>
              <span className="text-slate-500">{s.lib}</span>
            </figcaption>
          </figure>
        ))}
      </div>
    </>
  );
}
