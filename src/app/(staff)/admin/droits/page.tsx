import { Check, Minus } from "lucide-react";
import { requireStaff } from "@/core/staff/staff";
import { can, minRole, PERMISSION_GROUPS, STAFF_ROLE_LABELS, STAFF_ROLE_SUMMARY, STAFF_ROLES, rank } from "@/core/staff/permissions";
import { PageTitle, Panel, Pill } from "../_ui/ui";

export const metadata = { title: "Rôles et droits" };

export default async function RightsPage() {
  const staff = await requireStaff("overview.read", "/admin/droits");
  const mine = PERMISSION_GROUPS.flatMap((g) => g.items).filter((i) => can(staff.role, i.key)).length;
  const total = PERMISSION_GROUPS.flatMap((g) => g.items).length;

  return (
    <>
      <PageTitle
        title="Rôles et droits"
        description="Quatre niveaux ordonnés : chaque niveau a tous les droits du précédent, et quelques-uns en plus. Les droits sont vérifiés par le serveur sur chaque page et chaque action, jamais seulement dans l'affichage."
        help={
          <>
            Votre niveau : <b>{STAFF_ROLE_LABELS[staff.role]}</b> · {mine} droits sur {total}. On n&apos;attribue jamais un niveau égal ou supérieur au sien, et
            on n&apos;agit jamais sur son propre compte. Les décisions les plus lourdes (bannissement définitif, coupure d&apos;un service) demandent en plus l&apos;accord d&apos;un second membre.
          </>
        }
      />

      <div className="mb-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {STAFF_ROLES.map((r) => (
          <div key={r} className={`border bg-white p-5 ${r === staff.role ? "border-[#1a56cf] shadow-[inset_0_3px_0_#1a56cf]" : "border-slate-200"}`}>
            <p className="flex items-center justify-between font-heading text-base font-bold text-slate-900">
              {STAFF_ROLE_LABELS[r]}
              {r === staff.role && <Pill tone="blue">Vous</Pill>}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{STAFF_ROLE_SUMMARY[r]}</p>
          </div>
        ))}
      </div>

      {PERMISSION_GROUPS.map((g) => (
        <Panel key={g.domain} title={g.domain} flush>
          <div className="overflow-x-auto border-t border-slate-200">
            <table className="w-full min-w-[44rem] border-collapse text-left text-sm">
              <caption className="sr-only">Droits du domaine {g.domain} par niveau</caption>
              <thead>
                <tr className="border-b-2 border-slate-900 text-[12px] uppercase tracking-wide text-slate-800">
                  <th scope="col" className="px-4 py-3 font-bold">Droit</th>
                  {STAFF_ROLES.map((r) => (
                    <th key={r} scope="col" className={`w-36 px-3 py-3 text-center font-bold ${r === staff.role ? "bg-[#f5f8ff] text-[#1a56cf]" : ""}`}>{STAFF_ROLE_LABELS[r]}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {g.items.map((i) => (
                  <tr key={i.key}>
                    <th scope="row" className="px-4 py-3 font-normal">
                      <span className="text-slate-900">{i.label}</span>
                      <span className="block font-mono text-[11px] text-slate-400">{i.key}</span>
                    </th>
                    {STAFF_ROLES.map((r) => {
                      const ok = rank(r) >= rank(minRole(i.key));
                      return (
                        <td key={r} className={`px-3 py-3 text-center ${r === staff.role ? "bg-[#f5f8ff]" : ""}`}>
                          {ok ? <Check aria-label="Oui" className="mx-auto h-4 w-4 text-emerald-700" /> : <Minus aria-label="Non" className="mx-auto h-4 w-4 text-slate-300" />}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      ))}
    </>
  );
}
