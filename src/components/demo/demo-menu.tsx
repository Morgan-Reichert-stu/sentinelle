"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeftRight, FlaskConical, LayoutDashboard, MonitorPlay, Power } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

type Account = { key: string; name: string; company: string; role: string; current: boolean };

/**
 * PASTILLE « MODE DÉMO » : tous les contrôles de démonstration au même endroit
 * (changer d'entreprise, activer Sentinelle, ouvrir le bureau simulé).
 * N'est rendue que si DEMO_MODE=true (contrôlé côté serveur).
 */
export function DemoMenu({
  accounts,
  sentinelleOn,
  switchAccount,
  toggleSentinelle,
  variant = "light",
}: {
  accounts: Account[];
  sentinelleOn: boolean;
  switchAccount: (form: FormData) => Promise<void>;
  toggleSentinelle: () => Promise<void>;
  variant?: "light" | "dark";
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const switchTo = (key: string) =>
    start(async () => {
      const f = new FormData();
      f.set("account", key);
      f.set("next", key === "trr" ? "/a-traiter" : "/demo/mail");
      await switchAccount(f);
    });

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          "flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold transition",
          variant === "dark" ? "bg-white/10 text-white hover:bg-white/20" : "bg-violet-50 text-violet-700 ring-1 ring-violet-200 hover:bg-violet-100",
          pending && "opacity-60",
        )}
      >
        <FlaskConical className="size-4" /> Mode démo
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Jouer une entreprise</DropdownMenuLabel>
          {accounts.map((a) => (
            <DropdownMenuItem key={a.key} disabled={a.current || pending} onClick={() => switchTo(a.key)}>
              <ArrowLeftRight />
              <div className="leading-tight">
                <p className="font-medium">{a.company}{a.current && " (actuel)"}</p>
                <p className="text-xs text-muted-foreground">{a.name} · {a.role}</p>
              </div>
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => start(() => toggleSentinelle())}>
          <Power className={sentinelleOn ? "text-emerald-600" : ""} /> Sentinelle {sentinelleOn ? "activé — désactiver" : "désactivé — activer"}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => router.push("/demo")}><MonitorPlay /> Ouvrir le bureau simulé</DropdownMenuItem>
        <DropdownMenuItem onClick={() => router.push("/")}><LayoutDashboard /> Revenir à la console</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
