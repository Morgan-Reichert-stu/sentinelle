import type { Metadata } from "next";
import { Lock } from "lucide-react";
import { getSession } from "@/core/auth/session";
import { can } from "@/core/auth/permissions";
import { EmptyState, PageHeader } from "@/components/ui";
import { FecImport } from "./fec-import";

export const metadata: Metadata = { title: "Importer mes données" };

/** Import du FEC : fournisseurs et habitudes de paiement dès le premier jour. */
export default async function ImportPage() {
  const session = await getSession();
  const allowed = can(session.member.role, "finance.write");
  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 xl:px-8">
      <PageHeader
        title="Importer mes données"
        description="Un seul fichier, le FEC de votre comptabilité, et Sentinelle connaît vos fournisseurs et vos habitudes de paiement dès aujourd'hui. Il propose ensuite d'inviter ceux qui ne sont pas encore certifiés."
      />
      {allowed ? (
        <FecImport canInvite={can(session.member.role, "network.invite")} />
      ) : (
        <EmptyState icon={<Lock className="h-6 w-6" />} title="Import réservé à la finance" description="Demandez à un responsable, un administrateur ou à votre comptable d'importer le FEC." />
      )}
    </div>
  );
}
