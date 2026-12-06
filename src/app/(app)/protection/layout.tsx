import { ShieldCheck } from "lucide-react";
import { getSession } from "@/core/auth/session";
import { createClient } from "@/lib/supabase/server";
import { ProtectionTabs } from "@/components/protection/protection-tabs";
import { getSimpleMode } from "@/core/simple-mode";

export default async function ProtectionLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  const supabase = await createClient();
  const { simple } = await getSimpleMode();
  const { count } = await supabase.from("domain_watch").select("*", { count: "exact", head: true }).eq("organization_id", session.organization.id).eq("status", "open");
  return (
    <div className="px-6 py-6 xl:px-8">
      <div className="mb-4 flex items-center gap-3">
        <span className="rounded-2xl bg-brand-600 p-2.5 text-white"><ShieldCheck className="size-5" /></span>
        <div>
          <h1 className="text-2xl font-semibold">Protection</h1>
          <p className="text-sm text-muted-foreground">Ce que Sentinelle sait des menaces, ce qu&apos;il surveille pour vous, et ce que votre équipe apprend.</p>
        </div>
      </div>
      <ProtectionTabs simple={simple} badges={{ "/protection/domaines": count ?? 0 }} />
      {children}
    </div>
  );
}
