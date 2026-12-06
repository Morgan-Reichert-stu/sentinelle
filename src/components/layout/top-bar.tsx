import { logout } from "@/app/(auth)/actions";
import { Logo } from "@/components/logo";
import { CommandPalette, type PaletteData } from "./command-palette";
import { UserMenu } from "./user-menu";
import { AgentsWindowButton } from "@/components/agents/agents-window-button";
import { Presence } from "./presence";

/** Barre du haut épurée : recherche, présence, compte. */
export function TopBar({
  name,
  email,
  orgName,
  roleLabel,
  palette,
  presence,
  admin,
}: {
  name: string;
  email: string;
  orgName: string;
  roleLabel: string;
  palette: PaletteData;
  presence: { organizationId: string; memberId: string };
  admin?: boolean;
}) {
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
        <AgentsWindowButton />
        <UserMenu name={name} email={email} orgName={orgName} roleLabel={roleLabel} admin={admin} logout={logout} />
      </div>
    </header>
  );
}
