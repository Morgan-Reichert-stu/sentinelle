import { cn } from "@/lib/utils";

/**
 * LOGO SENTINELLE — « l'œil qui veille » : un sceau d'encre, une paupière tracée à la main,
 * une pupille bleue. Le nom en sérifée, comme une signature au bas d'un mot.
 * Couleurs : encre #1d1a17, bleu action #2f6ae0, papier #f6f3ec.
 */
export function LogoMark({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  const ink = inverted ? "#ffffff" : "#1d1a17";
  const paper = inverted ? "#1d1a17" : "#f6f3ec";
  return (
    <svg viewBox="0 0 32 32" className={cn("h-7 w-auto shrink-0", className)} aria-hidden>
      <circle cx="16" cy="16" r="15" fill={ink} />
      <path d="M5.5 17.2 C 9 10.6, 23 10.2, 26.5 16.6" fill="none" stroke={paper} strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="16" cy="18.2" r="4.6" fill="#2f6ae0" />
      <circle cx="17.6" cy="16.7" r="1.3" fill={paper} />
    </svg>
  );
}

export function Logo({ className = "", inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)} aria-label="Sentinelle">
      <LogoMark inverted={inverted} />
      <span className={cn("font-heading text-[23px] font-medium leading-none tracking-[-0.02em]", inverted ? "text-white" : "text-slate-900")}>Sentinelle</span>
    </div>
  );
}
