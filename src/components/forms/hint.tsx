import type { ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";
import { cn } from "@/components/ui";

const TONES = {
  ok: { icon: CheckCircle2, cls: "text-emerald-700" },
  warn: { icon: AlertTriangle, cls: "text-amber-700" },
  bad: { icon: XCircle, cls: "text-red-700" },
  neutral: { icon: Info, cls: "text-slate-500" },
} as const;

/** Ligne d'aide sous un champ (vert / orange / rouge / neutre). */
export function FieldHint({ tone, children }: { tone: keyof typeof TONES; children: ReactNode }) {
  const T = TONES[tone];
  return (
    <p className={cn("enter mt-1.5 flex items-start gap-1.5 text-xs leading-snug", T.cls)} aria-live="polite">
      <T.icon className="mt-px h-3.5 w-3.5 shrink-0" /> <span>{children}</span>
    </p>
  );
}
