import { ShieldCheck, ShieldAlert } from "lucide-react";
import { logout } from "@/app/(auth)/actions";
import { Logo } from "@/components/logo";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { CommandPalette, type PaletteData } from "./command-palette";
import { UserMenu } from "./user-menu";
import { AgentsWindowButton } from "@/components/agents/agents-window-button";
import { Presence } from "./presence";

/** Barre du haut épurée : recherche ⌘K, état de la protection, mode démo, compte. */
export function TopBar({
  name,
  email,
  orgName,
  roleLabel,
  openAlerts,
  palette,
  presence,
  admin,
}: {
  name: string;
  email: string;
  orgName: string;
  roleLabel: string;
  openAlerts: number;
  palette: PaletteData;
  presence: { organizationId: string; memberId: string };
  admin?: boolean;
}) {
  const ok = openAlerts === 0;
  const Icon = ok ? ShieldCheck : ShieldAlert;
  return (
    <header className="flex h-[calc(4rem+env(safe-area-inset-top))] shrink-0 items-center gap-4 px-4 pt-[env(safe-area-inset-top)]">
      <div className="shrink-0 pl-1 lg:w-[15.5rem] lg:pl-2">
        <Logo />
      </div>
      <div className="flex min-w-0 flex-1 justify-end sm:justify-start">
        <CommandPalette data={palette} />
      </div>
      <div className="ml-auto flex items-center gap-2">
        <Presence organizationId={presence.organizationId} memberId={presence.memberId} name={name} role={roleLabel} />
        <Tooltip>
          <TooltipTrigger
            className={cn(
              "hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold md:flex",
              ok ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800",
            )}
          >
            <Icon className="size-4" /> {ok ? "Protégé" : `${openAlerts} à vérifier`}
          </TooltipTrigger>
          <TooltipContent>{ok ? "Aucune situation à risque en attente." : "Des situations attendent votre vérification dans « À traiter »."}</TooltipContent>
        </Tooltip>
        <AgentsWindowButton />
        <UserMenu name={name} email={email} orgName={orgName} roleLabel={roleLabel} admin={admin} logout={logout} />
      </div>
    </header>
  );
}
