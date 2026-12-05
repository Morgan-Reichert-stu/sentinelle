import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getSession } from "@/core/auth/session";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/ui";
import { AlertDetail } from "@/components/inbox/alert-detail";

/** Lien direct vers une alerte (notifications, partage). */
export default async function AlertPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await getSession();
  const supabase = await createClient();
  const { data: alert } = await supabase.from("alerts").select("title").eq("id", id).maybeSingle();
  if (!alert) notFound();
  return (
    <div className="mx-auto max-w-4xl px-6 py-6 xl:px-8">
      <Link href="/a-traiter" className="mb-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-slate-600 hover:bg-surface-2">
        <ArrowLeft className="h-4 w-4" /> À traiter
      </Link>
      <PageHeader title={alert.title} />
      <AlertDetail alertId={id} returnTo={`/alerts/${id}`} />
    </div>
  );
}
