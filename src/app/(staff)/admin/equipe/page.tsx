import { requireStaff } from "@/core/staff/staff";
import { assignableRoles, canActOnStaff, STAFF_ROLE_LABELS, type StaffRole } from "@/core/staff/permissions";
import { staffDb, fmtDate, maskEmail } from "@/core/staff/db";
import { PageTitle, Panel, Table, Td, Pill, inputCls, labelCls } from "../_ui/ui";
import { StaffForm } from "../_ui/staff-form";
import { addStaffMember, changeStaffRole } from "../_actions/tools";

export const metadata = { title: "Équipe Sentinelle" };

/** Comptes de l'équipe (super-administration). Jamais sur soi-même ni sur un niveau égal ou supérieur. */
export default async function StaffTeamPage() {
  const staff = await requireStaff("staff.manage", "/admin/equipe");
  const db = staffDb();
  const { data } = await db.from("staff_members").select("user_id, role, created_at, last_seen").order("created_at");
  const rows = (data ?? []) as { user_id: string; role: StaffRole; created_at: string; last_seen: string | null }[];
  const emails = new Map<string, string>();
  await Promise.all(rows.map(async (r) => {
    const { data: u } = await db.auth.admin.getUserById(r.user_id);
    emails.set(r.user_id, u?.user?.email ?? "");
  }));
  const roles = assignableRoles(staff.role);

  return (
    <>
      <PageTitle title="Équipe Sentinelle" description="Niveaux : Support < Modération < Administration < Super-administration. Toute modification demande un nouveau code TOTP. Le premier super-administrateur se crée avec « pnpm staff:add »." />
      <Panel title="Membres de l'équipe" id="team">
        <Table caption="Membres de l'équipe Sentinelle" head={["Adresse", "Niveau", "Depuis", "Dernière activité", "Modifier"]} empty={!rows.length}>
          {rows.map((r) => {
            const editable = canActOnStaff(staff, { userId: r.user_id, role: r.role });
            return (
              <tr key={r.user_id}>
                <Td mono>{r.user_id === staff.userId ? `${emails.get(r.user_id)} (vous)` : maskEmail(emails.get(r.user_id))}</Td>
                <Td><Pill tone={r.role === "superadmin" ? "red" : r.role === "admin" ? "amber" : "blue"}>{STAFF_ROLE_LABELS[r.role]}</Pill></Td>
                <Td>{fmtDate(r.created_at)}</Td>
                <Td>{fmtDate(r.last_seen)}</Td>
                <Td>
                  {editable ? (
                    <StaffForm action={changeStaffRole} submit="Appliquer" tone="secondary">
                      <input type="hidden" name="user_id" value={r.user_id} />
                      <label htmlFor={`role-${r.user_id}`} className="sr-only">Nouveau niveau</label>
                      <select id={`role-${r.user_id}`} name="role" defaultValue={r.role} className={inputCls}>
                        {roles.map((x) => <option key={x} value={x}>{STAFF_ROLE_LABELS[x]}</option>)}
                        <option value="remove">Retirer l&apos;accès</option>
                      </select>
                    </StaffForm>
                  ) : (
                    <span className="text-xs text-slate-500">Non modifiable</span>
                  )}
                </Td>
              </tr>
            );
          })}
        </Table>
      </Panel>
      <Panel title="Ajouter une personne" id="add">
        <StaffForm action={addStaffMember} submit="Ajouter à l'équipe">
          <div className="flex flex-wrap gap-3">
            <div><label htmlFor="email" className={labelCls}>Adresse du compte Sentinelle</label><input id="email" name="email" type="email" required autoComplete="off" className={`${inputCls} w-80`} /></div>
            <div>
              <label htmlFor="role" className={labelCls}>Niveau</label>
              <select id="role" name="role" className={inputCls}>{roles.map((x) => <option key={x} value={x}>{STAFF_ROLE_LABELS[x]}</option>)}</select>
            </div>
          </div>
        </StaffForm>
      </Panel>
    </>
  );
}
