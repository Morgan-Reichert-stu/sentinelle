import type { Metadata } from "next";
import { Users } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Paramètres" };

export default function SettingsPage() {
  return (
    <div className="px-8 py-6">
      <PageHeader title="Paramètres" description="Équipe, hiérarchie et règles de l'entreprise." />
      <EmptyState icon={<Users className="h-6 w-6" />} title="Gestion de l'équipe" description="En cours de construction." />
    </div>
  );
}
