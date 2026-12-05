import type { Metadata } from "next";
import { Upload } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Importer mes données" };

// 🚧 Import du FEC prévu — voir docs/CODEMAP.md (§6)
export default function Page() {
  return (
    <div className="px-8 py-6">
      <PageHeader title="Importer mes données" description="Reprenez vos données existantes (CSV, Excel, FEC) en quelques minutes." />
      <EmptyState icon={<Upload className="h-6 w-6" />} title="Import bientôt disponible" description="Déposez un export de votre logiciel actuel : on s'occupe de la correspondance des colonnes." />
    </div>
  );
}
