import { ArrowLeftRight } from "lucide-react";
import { switchDemoAccount } from "@/app/(auth)/actions";
import { DEMO_ACCOUNTS } from "@/core/demo/accounts";
import { env } from "@/lib/env";
import { cn } from "@/components/ui";

/** Bouton « Jouer l'autre entreprise » — visible seulement si DEMO_MODE=true. */
export function AccountSwitcher({ currentEmail, variant = "light" }: { currentEmail: string; variant?: "light" | "dark" }) {
  if (!env.DEMO_MODE) return null;
  const others = DEMO_ACCOUNTS.filter((a) => a.email !== currentEmail);
  return (
    <div className="flex items-center gap-2">
      {others.map((a) => (
        <form key={a.key} action={switchDemoAccount}>
          <input type="hidden" name="account" value={a.key} />
          <input type="hidden" name="next" value={a.key === "trr" ? "/reseau/demandes" : "/demo/mail"} />
          <button
            title={`${a.name} — ${a.role}`}
            className={cn(
              "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition",
              variant === "dark" ? "bg-white/10 text-slate-200 hover:bg-white/20" : "bg-violet-50 text-violet-700 ring-1 ring-violet-200 hover:bg-violet-100",
            )}
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
            Jouer {a.company}
          </button>
        </form>
      ))}
    </div>
  );
}
