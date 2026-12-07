import Link from "next/link";
import { requireStaff } from "@/core/staff/staff";
import { fmtDate, maskEmail } from "@/core/staff/db";
import { partnerApplications } from "@/core/staff/partners";
import { isPartnerKind, PARTNER_KINDS } from "@/core/partners/portfolio";
import { PageTitle, Panel, Pill, Table, Td, KIND_LABELS, inputCls, labelCls } from "../_ui/ui";
import { StaffForm } from "../_ui/staff-form";
import { decidePartner } from "../_actions/partners";

export const metadata = { title: "Partenaires à agréer" };

const STATUS: Record<string, { label: string; tone: "amber" | "blue" | "green" | "red" }> = {
  pending: { label: "À vérifier", tone: "amber" },
  info_requested: { label: "Information demandée", tone: "blue" },
  approved: { label: "Agréé", tone: "green" },
  rejected: { label: "Refusé", tone: "red" },
};

/**
 * Candidatures des partenaires (banques, cabinets, assureurs et courtiers), vérifiées À LA MAIN :
 * le numéro déclaré se contrôle sur le registre officiel public (liens seulement, aucune lecture automatique).
 */
export default async function PartnerApplicationsPage() {
  await requireStaff("partners.review", "/admin/partenaires");
  const { waiting, decided, error } = await partnerApplications();

  return (
    <>
      <PageTitle
        title="Partenaires à agréer"
        description="Seuls les partenaires agréés peuvent inscrire des entreprises et attester leur identité. Vérifiez le numéro déclaré sur le registre officiel, puis décidez. Approuver demande un nouveau code TOTP ; chaque décision est journalisée et envoyée au partenaire par mail."
      />
      {error && <p role="alert" className="mb-4 text-sm text-red-700">Lecture impossible : {error}</p>}

      <Panel title={`En attente (${waiting.length})`} id="waiting">
        {!waiting.length && <p className="text-sm text-slate-500">Aucune candidature en attente.</p>}
        <ul className="space-y-4">
          {waiting.map((a) => {
            const K = isPartnerKind(a.kind) ? PARTNER_KINDS[a.kind] : null;
            const s = STATUS[a.partner_status];
            return (
              <li key={a.id} className="rounded-lg border border-slate-200 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-[#0d2556]">
                      <Link href={`/admin/entreprises/${a.id}`} className="hover:underline">{a.name}</Link>
                    </p>
                    <p className="text-sm text-slate-600">
                      {KIND_LABELS[a.kind] ?? a.kind} · SIREN <span className="font-mono">{a.siren ?? "—"}</span> · candidature du {fmtDate(a.partner_applied_at ?? a.created_at)}
                    </p>
                    <p className="text-sm text-slate-600">
                      Contact : {a.contact?.full_name ?? "—"}{a.partner_contact_role ? `, ${a.partner_contact_role}` : ""} ({maskEmail(a.contact?.email)})
                    </p>
                  </div>
                  {s && <Pill tone={s.tone}>{s.label}</Pill>}
                </div>

                <dl className="mt-3 grid gap-2 rounded-md bg-slate-50 p-3 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{K?.registryHint ?? "Numéro déclaré"}</dt>
                    <dd className="font-mono text-base text-slate-900">{a.partner_registration ?? "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">À vérifier sur</dt>
                    <dd>
                      {K ? (
                        <a href={K.registryUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#1a56cf] underline-offset-4 hover:underline">
                          {K.registryUrlLabel} ↗
                        </a>
                      ) : "—"}
                      <p className="text-xs text-slate-500">Recherchez le numéro et le nom ; comparez avec le SIREN et le domaine de l&apos;adresse du contact.</p>
                    </dd>
                  </div>
                </dl>
                {a.partner_review_note && (
                  <p className="mt-2 whitespace-pre-line rounded-md border border-blue-200 bg-blue-50 p-2 text-sm text-slate-700">{a.partner_review_note}</p>
                )}

                <div className="mt-3 grid gap-4 lg:grid-cols-3">
                  <StaffForm action={decidePartner} submit="Approuver" confirm={`Agréer ${a.name} ? Il pourra inscrire des entreprises et attester leur identité.`}>
                    <input type="hidden" name="id" value={a.id} />
                    <input type="hidden" name="decision" value="approve" />
                    <p className="text-xs text-slate-500">Numéro vérifié sur le registre officiel.</p>
                  </StaffForm>
                  <StaffForm action={decidePartner} submit="Demander une information" tone="secondary">
                    <input type="hidden" name="id" value={a.id} />
                    <input type="hidden" name="decision" value="info" />
                    <label htmlFor={`info-${a.id}`} className={labelCls}>Question au partenaire</label>
                    <textarea id={`info-${a.id}`} name="note" required minLength={10} maxLength={1000} rows={2} className={`${inputCls} h-auto w-full py-2`} />
                  </StaffForm>
                  <StaffForm action={decidePartner} submit="Refuser" tone="danger" confirm={`Refuser la candidature de ${a.name} ?`}>
                    <input type="hidden" name="id" value={a.id} />
                    <input type="hidden" name="decision" value="reject" />
                    <label htmlFor={`reject-${a.id}`} className={labelCls}>Motif (envoyé au partenaire)</label>
                    <textarea id={`reject-${a.id}`} name="note" required minLength={10} maxLength={1000} rows={2} className={`${inputCls} h-auto w-full py-2`} />
                  </StaffForm>
                </div>
              </li>
            );
          })}
        </ul>
      </Panel>

      <Panel title="Dernières décisions" id="decided">
        <Table caption="Dernières candidatures traitées" head={["Partenaire", "Type", "Numéro", "Décision", "Le", "Motif"]} empty={!decided.length}>
          {decided.map((a) => (
            <tr key={a.id}>
              <Td><Link href={`/admin/entreprises/${a.id}`} className="font-medium text-[#1a56cf] hover:underline">{a.name}</Link></Td>
              <Td>{KIND_LABELS[a.kind] ?? a.kind}</Td>
              <Td mono>{a.partner_registration ?? "—"}</Td>
              <Td><Pill tone={STATUS[a.partner_status]?.tone ?? "amber"}>{STATUS[a.partner_status]?.label ?? a.partner_status}</Pill></Td>
              <Td className="whitespace-nowrap">{fmtDate(a.partner_reviewed_at)}</Td>
              <Td className="max-w-sm">{a.partner_review_note ?? "—"}</Td>
            </tr>
          ))}
        </Table>
      </Panel>
    </>
  );
}
