import { PageHeader } from "@/components/ui";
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
    <div className="mx-auto max-w-6xl px-6 py-8 xl:px-8">
      <PageHeader title="Mon entreprise" description="Ce que vos partenaires voient de vous." />
      <NetworkTabs pending={count ?? 0} />
      {children}
    </div>
  );
}
