import Link from "next/link";
import { requireStaff } from "@/core/staff/staff";
import { staffDb, fmtDate, nowMs } from "@/core/staff/db";
import { PENDING_LABELS, type PendingKind } from "@/core/staff/four-eyes";
import { PageTitle, Panel, Table, Td, Pill } from "../_ui/ui";
import { StaffForm } from "../_ui/staff-form";
import { decidePendingAction } from "../_actions/tools";

export const metadata = { title: "Doubles validations" };

const STATUS: Record<string, { label: string; tone: "amber" | "green" | "red" | "slate" }> = {
  pending: { label: "En attente", tone: "amber" },
  approved: { label: "Accordée", tone: "green" },
  rejected: { label: "Refusée", tone: "red" },
  expired: { label: "Expirée", tone: "slate" },
};

/** « Quatre yeux » : une autre personne de l'équipe (admin ou plus) accorde ou refuse. Jamais sa propre demande. */
export default async function PendingPage() {
  const staff = await requireStaff("pending.approve", "/admin/validations");
  const { data } = await staffDb().from("staff_pending_actions").select("*").order("requested_at", { ascending: false }).limit(50);
  const now = nowMs();

  return (
    <>
      <PageTitle title="Doubles validations" description="Bannissements définitifs et lecture seule générale : la demande ne s'exécute qu'avec l'accord d'une autre personne de l'équipe (niveau admin ou plus). Expire après 24 h. Décider demande un nouveau code TOTP." />
      <Panel title="Demandes" id="list">
        <Table caption="Demandes en attente de seconde validation et historique" head={["Demandée le", "Action", "Résumé", "Cible", "Statut", "Décision"]} empty={!data?.length}>
          {(data ?? []).map((p: { id: string; action: PendingKind; summary: string; target_type: string | null; target_id: string | null; requested_by: string | null; requested_at: string; expires_at: string; status: string; decided_at: string | null }) => {
            const expired = p.status === "pending" && new Date(p.expires_at).getTime() < now;
            const status = expired ? "expired" : p.status;
            const mine = p.requested_by === staff.userId;
            return (
              <tr key={p.id}>
                <Td className="whitespace-nowrap">{fmtDate(p.requested_at)}</Td>
                <Td>{PENDING_LABELS[p.action] ?? p.action}</Td>
                <Td className="max-w-md">{p.summary}</Td>
                <Td>{p.target_type === "organization" && p.target_id ? <Link className="text-[#1a56cf] hover:underline" href={`/admin/entreprises/${p.target_id}`}>Entreprise</Link> : p.target_id ?? "—"}</Td>
                <Td><Pill tone={STATUS[status]?.tone ?? "slate"}>{STATUS[status]?.label ?? status}</Pill></Td>
                <Td>
                  {status === "pending" && (mine ? (
                    <span className="text-sm text-slate-500">Votre demande : une autre personne doit décider.</span>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      <StaffForm action={decidePendingAction} submit="Accorder" tone="danger" confirm="Accorder et exécuter cette action ?">
                        <input type="hidden" name="id" value={p.id} />
                        <input type="hidden" name="decision" value="approve" />
                      </StaffForm>
                      <StaffForm action={decidePendingAction} submit="Refuser" tone="secondary">
                        <input type="hidden" name="id" value={p.id} />
                        <input type="hidden" name="decision" value="reject" />
                      </StaffForm>
                    </div>
                  ))}
                  {p.decided_at && <span className="text-xs text-slate-500">le {fmtDate(p.decided_at)}</span>}
                </Td>
              </tr>
            );
          })}
        </Table>
      </Panel>
    </>
  );
}
