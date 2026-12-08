import Link from "next/link";
import { can, type StaffRole } from "@/core/staff/permissions";
import { fmtDate } from "@/core/staff/db";
import { CHANGED_BY_LABELS, levelHistory, publicLock } from "@/core/staff/network-ops";
import { LEVELS } from "@/core/network/levels";
import { Dropdown } from "./shell";
import { MenuLink, Panel, Pill, Table, Td, inputCls, qs } from "./ui";
import { StaffForm } from "./staff-form";
import { setPublicLock } from "../_actions/ops";

/**
 * Ajouts « opérations réseau » de la fiche entreprise (/admin/entreprises/[id]) : menu Actions (verrou de la fiche
 * publique, transfert, fusion) et panneau Historique des niveaux. Composants serveur qui lisent leurs propres données.
 */
export async function OpsOrgActions({ orgId, role }: { orgId: string; role: StaffRole }) {
  const canLock = can(role, "orgs.lock");
  const canMerge = can(role, "orgs.merge");
  const canTransfer = can(role, "orgs.transfer");
  if (!canLock && !canMerge && !canTransfer) return null;
  const lock = await publicLock(orgId);
  return (
    <>
      {lock.locked && <Pill tone="red">Fiche publique verrouillée</Pill>}
      <Dropdown label="Actions">
        {canLock && (
          <div className="border-b border-slate-200 px-3 pb-3 pt-2">
            <p className="font-medium text-slate-800">{lock.locked ? "Déverrouiller la fiche publique" : "Verrouiller la fiche publique"}</p>
            <p className="text-xs text-slate-500">
              {lock.locked
                ? `Verrouillée le ${fmtDate(lock.at)}${lock.reason ? ` : ${lock.reason}` : ""}.`
                : "Pendant une contestation, la page publique affiche « fiche en cours de vérification »."}
            </p>
            <StaffForm action={setPublicLock} submit={lock.locked ? "Déverrouiller" : "Verrouiller"} tone={lock.locked ? "secondary" : "danger"} confirm={lock.locked ? "Rendre la fiche publique à nouveau visible ?" : "Masquer le contenu de la fiche publique ?"}>
              <input type="hidden" name="organization_id" value={orgId} />
              <input type="hidden" name="lock" value={lock.locked ? "0" : "1"} />
              {!lock.locked && (
                <>
                  <label htmlFor={`lock-reason-${orgId}`} className="mt-2 block text-xs font-medium text-slate-700">Motif</label>
                  <input id={`lock-reason-${orgId}`} name="reason" required minLength={5} maxLength={500} className={`${inputCls} w-full`} />
                </>
              )}
            </StaffForm>
          </div>
        )}
        {canTransfer && <MenuLink href={qs("/admin/reseau/operations", { tab: "transfert", org: orgId })} label="Transférer l'espace" hint="Changer de dirigeant (départ, cession, compte perdu)" />}
        {canMerge && <MenuLink href={qs("/admin/reseau/operations", { tab: "fusion", kept: orgId })} label="Fusionner avec un doublon" hint="Cette fiche est gardée ; choisir la fiche absorbée" />}
        {canMerge && <MenuLink href={qs("/admin/reseau/operations", { tab: "niveaux", org: orgId })} label="Historique complet des niveaux" hint="Tous les changements de niveau de cette entreprise" />}
      </Dropdown>
    </>
  );
}

export async function OpsLevelHistoryPanel({ orgId, role }: { orgId: string; role: StaffRole }) {
  const { rows, error } = await levelHistory({ orgId, from: 0, to: 9 });
  return (
    <Panel
      title="Historique des niveaux"
      id="niveaux"
      description="Dix derniers changements du niveau de certification."
      actions={can(role, "orgs.merge") ? <Link className="text-sm font-semibold text-[#1a56cf] hover:underline" href={qs("/admin/reseau/operations", { tab: "niveaux", org: orgId })}>Tout l&apos;historique</Link> : null}
    >
      {error && <p role="alert" className="mb-3 text-sm text-red-700">Historique indisponible (migration 0037 appliquée ?).</p>}
      <Table caption="Changements de niveau de cette entreprise" head={["Date", "Avant", "Après", "Origine", "Motif"]} empty={!rows.length}>
        {rows.map((r) => (
          <tr key={r.id}>
            <Td className="whitespace-nowrap">{fmtDate(r.changed_at)}</Td>
            <Td>{r.from_level == null ? "—" : LEVELS[r.from_level]?.short ?? r.from_level}</Td>
            <Td>
              <Pill tone={r.to_level >= 3 ? "green" : r.to_level >= 1 ? "blue" : "slate"}>{LEVELS[r.to_level]?.short ?? r.to_level}</Pill>
              {r.from_level != null && r.to_level < r.from_level && <span className="ml-1 text-xs font-semibold text-red-700">baisse</span>}
            </Td>
            <Td>{CHANGED_BY_LABELS[r.changed_by_kind] ?? r.changed_by_kind}</Td>
            <Td className="max-w-md text-slate-700">{r.reason ?? "—"}</Td>
          </tr>
        ))}
      </Table>
    </Panel>
  );
}
