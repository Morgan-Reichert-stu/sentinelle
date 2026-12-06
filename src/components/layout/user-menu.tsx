"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Building2, KeyRound, LogOut, MonitorPlay, Settings, ShieldCheck } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Avatar } from "@/components/ui";

/** Menu du compte : identité, raccourcis, déconnexion. */
export function UserMenu({ name, email, orgName, roleLabel, admin, logout }: { name: string; email: string; orgName: string; roleLabel: string; admin?: boolean; logout: () => Promise<void> }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex items-center gap-3 rounded-full py-1 pl-3 pr-1 transition hover:bg-surface-2" aria-label="Menu du compte">
        <div className="hidden text-right text-xs leading-tight sm:block">
          <p className="font-semibold text-foreground">{orgName}</p>
          <p className="text-muted-foreground">{roleLabel}</p>
        </div>
        <Avatar name={name} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuGroup>
          <DropdownMenuLabel>
            <p className="font-semibold text-foreground">{name}</p>
            <p className="truncate text-xs font-normal text-muted-foreground">{email}</p>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => router.push("/reseau")}><Building2 /> Mon entreprise</DropdownMenuItem>
        <DropdownMenuItem onClick={() => router.push("/settings")}><Settings /> Réglages</DropdownMenuItem>
        <DropdownMenuItem onClick={() => router.push("/second-facteur?creer=1")}><KeyRound /> Clés d&apos;accès</DropdownMenuItem>
        {admin && <DropdownMenuItem onClick={() => router.push("/admin")}><ShieldCheck /> Administration</DropdownMenuItem>}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => router.push("/demo")} className="items-start">
          <MonitorPlay className="mt-0.5" />
          <span className="leading-tight">
            Bureau simulé
            <span className="block text-xs text-muted-foreground">Sentinelle dans les outils du quotidien</span>
          </span>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" disabled={pending} onClick={() => start(() => logout())}>
          <LogOut /> Se déconnecter
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
