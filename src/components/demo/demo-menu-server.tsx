import { switchDemoAccount } from "@/app/(auth)/actions";
import { toggleSentinelle } from "@/app/demo/actions";
import { DEMO_ACCOUNTS } from "@/core/demo/accounts";
import { isSentinelleOn } from "@/core/demo/mode";
import { env } from "@/lib/env";
import { DemoMenu } from "./demo-menu";

/** Rend la pastille « Mode démo » seulement si DEMO_MODE=true. */
export async function DemoMenuServer({ currentEmail, variant }: { currentEmail: string; variant?: "light" | "dark" }) {
  if (!env.DEMO_MODE) return null;
  const on = await isSentinelleOn();
  return (
    <DemoMenu
      accounts={DEMO_ACCOUNTS.map((a) => ({ key: a.key, name: a.name, company: a.company, role: a.role, current: a.email === currentEmail }))}
      sentinelleOn={on}
      switchAccount={switchDemoAccount}
      toggleSentinelle={toggleSentinelle}
      variant={variant}
    />
  );
}
