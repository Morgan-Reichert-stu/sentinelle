import Link from "next/link";
import { fmtDate } from "@/core/staff/db";
import { reportsForOrg, orgNames, REASON_LABELS, TARGET_LABELS } from "@/core/moderation/community";
import { Panel, Pill, Severity, Table, Td } from "./ui";

const STATUS: Record<string, { label: string; tone: "amber" | "green" | "slate" }> = {
  new: { label: "nouveau", tone: "amber" },
  reviewed: { label: "examiné", tone: "green" },
  dismissed: { label: "écarté", tone: "slate" },
};

/**
 * Signalements de la communauté reçus par une entreprise (fiche entreprise de la console).
 * Composant serveur : à n'afficher qu'après requireStaff (droit moderation.read).
 */
export async function CommunityReportsPanel({ orgId }: { orgId: string }) {
  const reports = await reportsForOrg(orgId, 20);
  const names = await orgNames(reports.map((r) => r.reporter_org_id));
  return (
    <Panel
      title={`Signalements de la communauté (${reports.length}${reports.length >= 20 ? " derniers" : ""})`}
      id="communaute"
      description="Fiche publique et fiches partenaires de la console. L'auteur n'est jamais communiqué à l'entreprise signalée."
    >
      <Table caption="Signalements de la communauté reçus par cette entreprise" head={["Date", "Motif", "Gravité", "Origine", "Auteur", "Détail", "État"]} empty={!reports.length}>
        {reports.map((r) => (
          <tr key={r.id}>
            <Td className="whitespace-nowrap">{fmtDate(r.created_at)}</Td>
            <Td>{REASON_LABELS[r.reason] ?? r.reason}</Td>
            <Td><Severity value={r.severity} /></Td>
            <Td>{TARGET_LABELS[r.target_type] ?? r.target_type}</Td>
            <Td>
              {r.reporter_org_id ? (
                <Link className="text-[#1a56cf] hover:underline" href={`/admin/entreprises/${r.reporter_org_id}`}>{names.get(r.reporter_org_id) ?? "Membre du réseau"}</Link>
              ) : r.reporter_user_id ? "Personne connectée" : "Visiteur anonyme"}
            </Td>
            <Td className="max-w-sm whitespace-pre-line text-slate-700">{r.details ?? "—"}</Td>
            <Td><Pill tone={STATUS[r.status]?.tone ?? "slate"}>{STATUS[r.status]?.label ?? r.status}</Pill></Td>
          </tr>
        ))}
      </Table>
    </Panel>
  );
}
