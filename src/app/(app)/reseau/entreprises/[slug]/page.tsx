import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getSession } from "@/core/auth/session";
import { partnerBySlug } from "@/core/network/registry";
import { createClient } from "@/lib/supabase/server";
import { ProfileView } from "@/components/network/profile-view";

/** Page d'un partenaire. Les contacts ne sont visibles qu'en cas de relation active. */
export default async function PartnerPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const session = await getSession();
  const profile = await partnerBySlug(slug);
  if (!profile) notFound();

  const supabase = await createClient();
  const { data: rel } = await supabase
    .from("org_relationships")
    .select("id")
    .or(`and(customer_org_id.eq.${session.organization.id},supplier_org_id.eq.${profile.id}),and(customer_org_id.eq.${profile.id},supplier_org_id.eq.${session.organization.id})`)
    .eq("status", "active")
    .maybeSingle();
  const related = !!rel || profile.id === session.organization.id;

  return (
    <div>
      <Link href="/reseau" className="mb-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-slate-600 hover:bg-surface-2">
        <ArrowLeft className="h-4 w-4" /> Réseau
      </Link>
      <ProfileView p={profile} showContacts={related} />
      {!related && <p className="mt-3 text-sm text-slate-500">Les contacts de confiance ne sont visibles que par les partenaires reliés.</p>}
    </div>
  );
}
