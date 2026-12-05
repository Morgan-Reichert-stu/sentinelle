import { Network } from "lucide-react";
import { getSession } from "@/core/auth/session";
import { createClient } from "@/lib/supabase/server";
import { NetworkTabs } from "@/components/network/network-tabs";

export default async function NetworkLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  const supabase = await createClient();
  const { count } = await supabase
    .from("verification_requests")
    .select("*", { count: "exact", head: true })
    .eq("target_org_id", session.organization.id)
    .eq("status", "pending");
  return (
    <div className="px-6 py-6 xl:px-8">
      <div className="mb-4 flex items-center gap-3">
        <span className="rounded-2xl bg-brand-600 p-2.5 text-white"><Network className="h-5 w-5" /></span>
        <div>
          <h1 className="text-[22px] font-normal">Réseau Sentinelle</h1>
          <p className="text-sm text-slate-500">La double vérification entre entreprises : vos partenaires confirment eux-mêmes leurs demandes sensibles.</p>
        </div>
      </div>
      <NetworkTabs pending={count ?? 0} />
      {children}
    </div>
  );
}
