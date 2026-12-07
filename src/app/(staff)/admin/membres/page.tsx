import Link from "next/link";
import { requireStaff } from "@/core/staff/staff";
import { can } from "@/core/staff/permissions";
import { staffDb, fmtDate, maskEmail, pageOf, PAGE_SIZE } from "@/core/staff/db";
import { PageTitle, Panel, Table, Td, Pill, Pager, qs, sp, inputCls, labelCls } from "../_ui/ui";
import { StaffForm } from "../_ui/staff-form";
import { deactivateMember, resetMemberMfa } from "../_actions/tools";

export const metadata = { title: "Membres" };

const ROLES: Record<string, string> = { owner: "Dirigeant", admin: "Administrateur", manager: "Responsable", accountant: "Comptable", employee: "Salarié", viewer: "Lecture seule" };

type Member = { id: string; organization_id: string; user_id: string | null; full_name: string; role: string; email: string; is_active: boolean; created_at: string; source: string; organizations: { name: string } | null };

export default async function MembersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const staff = await requireStaff("members.read", "/admin/membres");
  const params = await searchParams;
  const q = sp(params.q).replace(/[%,()]/g, " ").trim().slice(0, 80);
  const role = ROLES[sp(params.role)] ? sp(params.role) : "";
  const active = ["yes", "no"].includes(sp(params.active)) ? sp(params.active) : "";
  const page = pageOf(params.p);
  let query = staffDb()
    .from("organization_members")
    .select("id, organization_id, user_id, full_name, role, email, is_active, created_at, source, organizations(name)")
    .order("created_at", { ascending: false });
  if (q) query = query.ilike("full_name", `%${q}%`);
  if (role) query = query.eq("role", role);
  if (active) query = query.eq("is_active", active === "yes");
  const { data } = await query.range((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const rows = (data ?? []) as unknown as Member[];
  const manage = can(staff.role, "members.manage");

  return (
    <>
      <PageTitle title="Membres" description="Membres de toutes les entreprises. Les adresses sont masquées (seul le domaine reste visible). Désactiver un membre ou réinitialiser sa double authentification demande un nouveau code TOTP." />
      <form role="search" aria-label="Filtrer les membres" className="mb-4 flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div><label htmlFor="q" className={labelCls}>Nom</label><input id="q" name="q" defaultValue={q} className={`${inputCls} w-64`} /></div>
        <div>
          <label htmlFor="role" className={labelCls}>Rôle</label>
          <select id="role" name="role" defaultValue={role} className={inputCls}>
            <option value="">Tous</option>
            {Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="active" className={labelCls}>État</label>
          <select id="active" name="active" defaultValue={active} className={inputCls}>
            <option value="">Tous</option><option value="yes">Actifs</option><option value="no">Désactivés</option>
          </select>
        </div>
        <button className="h-10 rounded-md bg-[#1a56cf] px-4 text-sm font-semibold text-white hover:bg-[#1647ad]">Filtrer</button>
      </form>

      <Panel title="Membres" id="members">
        <Table caption="Membres de toutes les entreprises" head={["Nom", "Adresse", "Entreprise", "Rôle", "Source", "Depuis", "État", ...(manage ? ["Actions"] : [])]} empty={!rows.length}>
          {rows.slice(0, PAGE_SIZE).map((m) => (
            <tr key={m.id}>
              <Td>{m.full_name}</Td>
              <Td mono>{maskEmail(m.email)}</Td>
              <Td><Link className="text-[#1a56cf] hover:underline" href={`/admin/entreprises/${m.organization_id}`}>{m.organizations?.name ?? "—"}</Link></Td>
              <Td>{ROLES[m.role] ?? m.role}</Td>
              <Td>{m.source}</Td>
              <Td className="whitespace-nowrap">{fmtDate(m.created_at)}</Td>
              <Td>{m.is_active ? <Pill tone="green">actif</Pill> : <Pill>désactivé</Pill>}</Td>
              {manage && (
                <Td>
                  <details>
                    <summary className="cursor-pointer text-sm font-semibold text-[#1a56cf]">Gérer</summary>
                    <div className="mt-2 w-72 space-y-3">
                      {m.is_active && (
                        <StaffForm action={deactivateMember} submit="Désactiver" tone="danger" confirm="Désactiver ce membre ? Il perdra l'accès à l'espace de son entreprise.">
                          <input type="hidden" name="id" value={m.id} />
                          <label htmlFor={`r1-${m.id}`} className="sr-only">Motif de la désactivation</label>
                          <input id={`r1-${m.id}`} name="reason" required minLength={5} placeholder="Motif" className={`${inputCls} w-full`} />
                        </StaffForm>
                      )}
                      {m.user_id && (
                        <StaffForm action={resetMemberMfa} submit="Réinitialiser la double authentification" tone="secondary" confirm="Réinitialiser la double authentification de ce membre ?">
                          <input type="hidden" name="id" value={m.id} />
                          <label htmlFor={`r2-${m.id}`} className="sr-only">Comment l&apos;identité a été vérifiée</label>
                          <input id={`r2-${m.id}`} name="reason" required minLength={5} placeholder="Identité vérifiée comment ?" className={`${inputCls} w-full`} />
                        </StaffForm>
                      )}
                    </div>
                  </details>
                </Td>
              )}
            </tr>
          ))}
        </Table>
        <Pager page={page} hasNext={rows.length > PAGE_SIZE} href={(p) => qs("/admin/membres", { q, role, active, p })} />
      </Panel>
    </>
  );
}
