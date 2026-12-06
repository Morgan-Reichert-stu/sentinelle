"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Apparition douce au défilement (une seule fois). Respecte « réduire les animations ». */
export function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setShown(true); io.disconnect(); } }, { threshold: 0.1, rootMargin: "0px 0px -40px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${Math.round(delay / 2)}ms` }}
      className={cn("transition-all duration-500 ease-out motion-reduce:transition-none", shown ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0", className)}
    >
      {children}
    </div>
  );
}
