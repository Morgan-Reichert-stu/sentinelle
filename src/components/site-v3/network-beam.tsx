"use client";

import { forwardRef, useRef } from "react";
import { Building2, Calculator, Landmark, ShieldCheck, Truck } from "lucide-react";
import { AnimatedBeam } from "@/components/ui/animated-beam";
import { cn } from "@/lib/utils";

/** Le réseau (Magic UI Animated Beam) : votre entreprise demande, le vrai fournisseur confirme, vos partenaires attestent. */
const Node = forwardRef<HTMLDivElement, { className?: string; children: React.ReactNode; label: string }>(({ className, children, label }, ref) => (
  <div className="flex flex-col items-center gap-2">
    <div ref={ref} className={cn("z-10 grid size-14 place-items-center rounded-full border border-slate-200 bg-white shadow-sm", className)}>{children}</div>
    <span className="text-center text-xs font-medium text-slate-700">{label}</span>
  </div>
));
Node.displayName = "Node";

export function NetworkBeam() {
  const box = useRef<HTMLDivElement>(null);
  const me = useRef<HTMLDivElement>(null);
  const hub = useRef<HTMLDivElement>(null);
  const supplier = useRef<HTMLDivElement>(null);
  const bank = useRef<HTMLDivElement>(null);
  const firm = useRef<HTMLDivElement>(null);
  return (
    <div ref={box} className="relative flex h-72 w-full max-w-2xl items-center justify-between px-4" aria-hidden>
      <Node ref={me} label="Votre entreprise"><Building2 className="size-6 text-[#0B1B3F]" /></Node>
      <Node ref={hub} label="Sentinelle" className="size-20 border-[#1A56CF]/30"><ShieldCheck className="size-9 text-[#1A56CF]" /></Node>
      <div className="flex flex-col gap-6">
        <Node ref={supplier} label="Le vrai fournisseur"><Truck className="size-6 text-[#0F8A5F]" /></Node>
        <Node ref={bank} label="Votre banque"><Landmark className="size-6 text-[#0B1B3F]" /></Node>
        <Node ref={firm} label="Votre cabinet"><Calculator className="size-6 text-[#0B1B3F]" /></Node>
      </div>
      <AnimatedBeam containerRef={box} fromRef={me} toRef={hub} gradientStartColor="#1A56CF" gradientStopColor="#0F8A5F" />
      <AnimatedBeam containerRef={box} fromRef={hub} toRef={supplier} gradientStartColor="#1A56CF" gradientStopColor="#0F8A5F" curvature={-40} />
      <AnimatedBeam containerRef={box} fromRef={hub} toRef={bank} gradientStartColor="#1A56CF" gradientStopColor="#0F8A5F" delay={0.6} />
      <AnimatedBeam containerRef={box} fromRef={hub} toRef={firm} gradientStartColor="#1A56CF" gradientStopColor="#0F8A5F" curvature={40} delay={1.2} />
    </div>
  );
}
