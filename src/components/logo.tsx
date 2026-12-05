import { ShieldCheck } from "lucide-react";

export function Logo({ className = "", inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <div
        className={`flex h-9 w-9 items-center justify-center rounded-xl ${
          inverted ? "bg-white text-brand-600" : "bg-gradient-to-br from-brand-500 to-indigo-600 text-white"
        }`}
      >
        <ShieldCheck className="h-5 w-5" />
      </div>
      <span className={`text-[22px] font-medium tracking-tight ${inverted ? "text-white" : "text-slate-700"}`}>Sentinelle</span>
    </div>
  );
}
