import { requireStaff } from "@/core/staff/staff";
import { fmtDate, maskEmail } from "@/core/staff/db";
import { groupByPartner, waitlist } from "@/core/staff/partners";
import { PageTitle, Panel, Stat, Table, Td } from "../_ui/ui";

export const metadata = { title: "Liste d'attente" };

/**
 * « Mon entreprise veut être protégée » : entreprises sans partenaire équipé.
 * Regroupées par la banque ou le cabinet qu'elles déclarent : ce sont les partenaires à démarcher en premier.
 */
export default async function WaitlistPage() {
  await requireStaff("waitlist.read", "/admin/liste-attente");
  const { rows, error } = await waitlist();
  const groups = groupByPartner(rows);
  const named = groups.filter((g) => g.key);

  return (
    <>
      <PageTitle
        title="Liste d'attente"
        description="Entreprises qui veulent être protégées et dont la banque, le cabinet ou l'assureur n'est pas encore partenaire. Gardées 12 mois. Les adresses sont masquées ici ; l'export (journalisé) les contient."
        actions={
          <a href="/admin/liste-attente/export" className="inline-flex h-10 items-center rounded-md bg-[#1a56cf] px-4 text-sm font-semibold text-white hover:bg-[#1647ad] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#1a56cf]">
            Exporter (CSV)
          </a>
        }
      />
      {error && <p role="alert" className="mb-4 text-sm text-red-700">Lecture impossible : {error}</p>}
      <dl className="mb-6 grid gap-4 sm:grid-cols-3">
        <Stat label="Demandes" value={rows.length} />
        <Stat label="Partenaires cités" value={named.length} tone="blue" />
        <Stat label="Le plus demandé" value={named[0] ? `${named[0].rows.length}` : "—"} hint={named[0]?.label} />
      </dl>

      {groups.map((g) => (
        <Panel key={g.key || "none"} title={`${g.label} (${g.rows.length})`}>
          <Table caption={`Demandes citant ${g.label}`} head={["Entreprise", "SIREN", "Contact", "Adresse", "Reçue le"]}>
            {g.rows.map((r) => (
              <tr key={r.id}>
                <Td>{r.company_name}</Td>
                <Td mono>{r.siren}</Td>
                <Td>{r.contact_name}</Td>
                <Td>{maskEmail(r.email)}</Td>
                <Td className="whitespace-nowrap">{fmtDate(r.created_at)}</Td>
              </tr>
            ))}
          </Table>
        </Panel>
      ))}
      {!rows.length && !error && <p className="text-sm text-slate-500">Aucune demande pour l&apos;instant.</p>}
    </>
  );
}
