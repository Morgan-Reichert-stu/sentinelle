import { PageHeader } from "@/components/ui";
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
    <div className="mx-auto max-w-6xl px-6 py-8 xl:px-8">
      <PageHeader title="Protection" description="Les menaces connues, vos domaines surveillés, la formation de l&apos;équipe." />
      <ProtectionTabs simple={simple} badges={{ "/protection/domaines": count ?? 0 }} />
      {children}
    </div>
  );
}
