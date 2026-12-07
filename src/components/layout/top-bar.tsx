import { logout } from "@/app/(auth)/actions";
import { Logo } from "@/components/logo";
import { CommandPalette, type PaletteData } from "./command-palette";
import { UserMenu } from "./user-menu";

/** Barre du haut épurée : recherche, compte. */
export function TopBar({
  name,
  email,
  orgName,
  roleLabel,
  palette,
}: {
  name: string;
  email: string;
  orgName: string;
  roleLabel: string;
  palette: PaletteData;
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
        <UserMenu name={name} email={email} orgName={orgName} roleLabel={roleLabel} logout={logout} />
      </div>
    </header>
  );
}
