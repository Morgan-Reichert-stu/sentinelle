import { requireStaff } from "@/core/staff/staff";
import { canActOnStaff, rank, STAFF_ROLE_LABELS, STAFF_ROLES, type StaffRole } from "@/core/staff/permissions";
import { staffDb, fmtDate, maskEmail, nowMs } from "@/core/staff/db";
import { REVIEW_PERIOD_MONTHS } from "@/core/staff/compliance";
import { PageTitle, Panel, StatStrip, Table, Td, Pill, inputCls, labelCls } from "../_ui/ui";
import { StaffForm } from "../_ui/staff-form";
import { createEmergencyAccess, endEmergencyAccess, recordAccessReview, setStaffIpPrefixes } from "../_actions/ops";

export const metadata = { title: "Revue des accès" };

type Member = { user_id: string; role: StaffRole; created_at: string; last_seen: string | null; allowed_ip_prefixes: string[] | null; expires_at: string | null };

/** Revue trimestrielle des accès de l'équipe, restriction par adresse IP, accès d'urgence temporaire (super-administration). */
export default async function AccessReviewPage() {
  const staff = await requireStaff("access.review", "/admin/acces");
  const db = staffDb();
  const [members, reviews] = await Promise.all([
    db.from("staff_members").select("user_id, role, created_at, last_seen, allowed_ip_prefixes, expires_at").order("created_at"),
    db.from("staff_access_reviews").select("id, reviewer, at, summary, next_due_at").order("at", { ascending: false }).limit(8),
  ]);
  const rows = (members.data ?? []) as Member[];
  const now = nowMs();

  // Adresse et double authentification de chaque membre (API d'administration d'Auth)
  const info = new Map<string, { email: string; mfa: boolean; lastSignIn: string | null }>();
  await Promise.all(rows.map(async (r) => {
    const { data } = await db.auth.admin.getUserById(r.user_id);
    const u = data?.user;
    info.set(r.user_id, { email: u?.email ?? "", mfa: (u?.factors ?? []).some((f) => f.status === "verified"), lastSignIn: u?.last_sign_in_at ?? null });
  }));

  const reviewRows = (reviews.data ?? []) as { id: string; reviewer: string | null; at: string; summary: string | null; next_due_at: string }[];
  const last = reviewRows[0] ?? null;
  const overdue = !last || new Date(last.next_due_at).getTime() < now;
  const dormant = rows.filter((r) => !r.last_seen || now - new Date(r.last_seen).getTime() > 90 * 86_400_000).length;
  const noMfa = rows.filter((r) => !info.get(r.user_id)?.mfa).length;
  const emergency = rows.filter((r) => r.expires_at && new Date(r.expires_at).getTime() > now).length;
  const emergencyRoles = STAFF_ROLES.filter((r) => rank(r) <= rank("admin") && rank(r) < rank(staff.role));

  return (
    <>
      <PageTitle
        title="Revue des accès"
        description={`Une fois par trimestre, vérifiez que chaque personne de l'équipe a encore besoin de son accès et du niveau qu'elle a. Enregistrez la revue : la prochaine est due ${REVIEW_PERIOD_MONTHS} mois plus tard.`}
        help={<>Retirez les accès inutilisés depuis 90 jours, limitez les comptes sensibles au réseau de l&apos;entreprise, et préférez un accès d&apos;urgence (qui expire seul) à un accès permanent pour un besoin ponctuel. Les niveaux se changent dans Administration &gt; Équipe Sentinelle.</>}
      />

      {overdue && (
        <p role="alert" className="mb-6 border-l-4 border-red-600 bg-red-50 px-4 py-3 text-sm text-red-900">
          {last ? `La revue du trimestre est en retard (due le ${fmtDate(last.next_due_at)}).` : "Aucune revue des accès n'a encore été enregistrée."} Faites-la maintenant.
        </p>
      )}

      <StatStrip
        title="État des accès"
        items={[
          { label: "Membres de l'équipe", value: rows.length },
          { label: "Inactifs depuis 90 jours", value: dormant, tone: dormant ? "amber" : "green" },
          { label: "Sans double authentification", value: noMfa, tone: noMfa ? "red" : "green", hint: "Elle leur sera demandée à la connexion" },
          { label: "Accès d'urgence en cours", value: emergency, tone: emergency ? "amber" : "slate" },
        ]}
      />

      <Panel title="Membres et restrictions" id="members" description="Préfixes IP : début d'adresse autorisé (ex. 203.0.113. ou 2001:db8:), un par ligne. Vide = pas de restriction. Hors liste, la console répond « page introuvable ».">
        <Table caption="Membres de l'équipe, niveau, activité, double authentification, adresses autorisées, expiration" head={["Membre", "Niveau", "Dernière activité", "Double auth.", "IP autorisées", "Expiration"]} empty={!rows.length}>
          {rows.map((r) => {
            const i = info.get(r.user_id);
            const self = r.user_id === staff.userId;
            const editable = self || canActOnStaff(staff, { userId: r.user_id, role: r.role });
            const expired = !!r.expires_at && new Date(r.expires_at).getTime() <= now;
            return (
              <tr key={r.user_id}>
                <Td mono>{self ? `${i?.email} (vous)` : maskEmail(i?.email)}<span className="block font-sans text-xs text-slate-500">depuis le {fmtDate(r.created_at)}</span></Td>
                <Td><Pill tone={r.role === "superadmin" ? "red" : r.role === "admin" ? "amber" : "blue"}>{STAFF_ROLE_LABELS[r.role]}</Pill></Td>
                <Td className="whitespace-nowrap">
                  {fmtDate(r.last_seen)}
                  {(!r.last_seen || now - new Date(r.last_seen).getTime() > 90 * 86_400_000) && <span className="mt-1 block"><Pill tone="amber">inactif</Pill></span>}
                </Td>
                <Td>{i?.mfa ? <Pill tone="green">activée</Pill> : <Pill tone="red">absente</Pill>}</Td>
                <Td className="min-w-[16rem]">
                  {editable ? (
                    <StaffForm action={setStaffIpPrefixes} submit="Enregistrer" tone="secondary">
                      <input type="hidden" name="user_id" value={r.user_id} />
                      <label htmlFor={`ip-${r.user_id}`} className="sr-only">Préfixes d&apos;adresse IP autorisés</label>
                      <textarea id={`ip-${r.user_id}`} name="prefixes" rows={2} defaultValue={(r.allowed_ip_prefixes ?? []).join("\n")} placeholder="Aucune restriction" className={`${inputCls} h-auto w-full rounded-2xl py-2 font-mono text-xs`} />
                    </StaffForm>
                  ) : (
                    <span className="font-mono text-xs">{(r.allowed_ip_prefixes ?? []).join(", ") || "Aucune restriction"}</span>
                  )}
                </Td>
                <Td className="whitespace-nowrap">
                  {r.expires_at ? (
                    <>
                      <Pill tone={expired ? "slate" : "amber"}>{expired ? "expiré" : "urgence"}</Pill>
                      <span className="block text-xs text-slate-600">{expired ? "le" : "jusqu'au"} {fmtDate(r.expires_at)}</span>
                      {!self && (
                        <StaffForm action={endEmergencyAccess} submit={expired ? "Supprimer" : "Mettre fin"} tone="secondary" confirm="Retirer cet accès d'urgence ?">
                          <input type="hidden" name="user_id" value={r.user_id} />
                        </StaffForm>
                      )}
                    </>
                  ) : "Permanent"}
                </Td>
              </tr>
            );
          })}
        </Table>
      </Panel>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Enregistrer la revue du trimestre" id="review" description={last ? `Dernière revue le ${fmtDate(last.at)} ; prochaine échéance le ${fmtDate(last.next_due_at)}.` : "Aucune revue enregistrée."}>
          <StaffForm action={recordAccessReview} submit="Enregistrer la revue">
            <label htmlFor="summary" className={labelCls}>Conclusions</label>
            <textarea id="summary" name="summary" required minLength={10} maxLength={2000} rows={4} placeholder="Ex. : accès de X retiré (départ), niveau de Y abaissé, aucun autre changement." className={`${inputCls} h-auto w-full rounded-2xl py-2`} />
            <p className="mt-2 text-xs text-slate-500">Une photographie de la liste (niveaux, adresses autorisées, expirations) est jointe à la revue.</p>
          </StaffForm>
          {reviewRows.length > 0 && (
            <ul className="mt-5 divide-y divide-slate-200 border-t border-slate-200 text-sm">
              {reviewRows.map((r) => (
                <li key={r.id} className="py-2">
                  <span className="font-semibold">{fmtDate(r.at)}</span> — {r.summary ?? "—"}
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Accès d'urgence temporaire" id="emergency" description="Pour une personne extérieure à l'équipe (renfort, prestataire) : l'accès s'arrête seul à l'échéance. Administration au plus ; double authentification exigée comme pour tous.">
          {emergencyRoles.length === 0 ? (
            <p className="text-sm text-slate-600">Aucun niveau attribuable.</p>
          ) : (
            <StaffForm action={createEmergencyAccess} submit="Créer l'accès d'urgence" tone="danger" confirm="Créer cet accès temporaire à la console ?">
              <div className="flex flex-wrap gap-3">
                <div>
                  <label htmlFor="em-email" className={labelCls}>Adresse du compte Sentinelle</label>
                  <input id="em-email" name="email" type="email" required autoComplete="off" className={`${inputCls} w-72`} />
                </div>
                <div>
                  <label htmlFor="em-role" className={labelCls}>Niveau</label>
                  <select id="em-role" name="role" className={inputCls}>
                    {emergencyRoles.map((r) => <option key={r} value={r}>{STAFF_ROLE_LABELS[r]}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="em-hours" className={labelCls}>Durée (heures)</label>
                  <input id="em-hours" name="hours" type="number" min={1} max={72} defaultValue={8} required className={`${inputCls} w-28`} />
                </div>
              </div>
              <label htmlFor="em-reason" className={`${labelCls} mt-3`}>Motif</label>
              <input id="em-reason" name="reason" required minLength={10} maxLength={500} className={`${inputCls} w-full`} />
            </StaffForm>
          )}
        </Panel>
      </div>
    </>
  );
}
