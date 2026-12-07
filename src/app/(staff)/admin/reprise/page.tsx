import { requireStaff } from "@/core/staff/staff";
import { safeNext } from "@/lib/safe-next";
import { PageTitle } from "../_ui/ui";
import { ReauthForm } from "./reauth-form";

export const metadata = { title: "Reprise de session" };

/** Session d'équipe inactive depuis plus de 30 minutes : nouveau code TOTP avant de continuer. */
export default async function ReauthPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  await requireStaff("overview.read", "/admin/reprise", { skipIdle: true });
  const raw = safeNext((await searchParams).next);
  const next = raw.startsWith("/admin") ? raw : "/admin";
  return (
    <div className="mx-auto max-w-md">
      <PageTitle title="Reprise de session" description="Votre session de console est restée inactive plus de 30 minutes. Saisissez le code affiché dans votre application d'authentification pour continuer." />
      <ReauthForm next={next} />
    </div>
  );
}
