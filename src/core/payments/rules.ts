/**
 * GARDE-FOUS avant la validation d'un virement (logique pure, testée).
 * Chaque garde-fou qui tient bloque la validation ; tous sont listés pour que la personne
 * sache quoi faire. Aucun ne peut être contourné par celui qui a saisi le virement.
 */
export const WAITING_HOURS = 72;

export type PaymentFacts = {
  status: string;
  amount: number;
  requestedBy: string | null;
  approver: { memberId: string; role: string; approvalLimit: number; canApprove: boolean };
  /** IBAN du virement : date d'ajout et état de vérification (null = IBAN hors fiche). */
  account: { createdAt: string; verification: string } | null;
  openAlerts: number;
  /** Blocage posé par les agents (virement ou IBAN) et non levé par une personne. */
  held: boolean;
  now: string;
};

export type Blocker = { code: "status" | "role" | "same_person" | "limit" | "hold" | "open_alert" | "callback_failed" | "waiting_period" | "unknown_account"; message: string };

const VERIFIED = ["callback_ok", "partner_confirmed"];

export function paymentBlockers(f: PaymentFacts): Blocker[] {
  const out: Blocker[] = [];
  if (f.status !== "pending_approval") return [{ code: "status", message: "Ce virement n'attend pas de validation." }];
  if (!f.approver.canApprove) out.push({ code: "role", message: "Votre rôle ne permet pas de valider un virement." });
  if (!f.requestedBy || f.requestedBy === f.approver.memberId) out.push({ code: "same_person", message: "Un virement est validé par une autre personne que celle qui l'a saisi." });
  if (f.approver.role !== "owner" && f.amount > f.approver.approvalLimit) out.push({ code: "limit", message: `Le montant dépasse votre plafond de validation (${f.approver.approvalLimit.toLocaleString("fr-FR")} €).` });
  if (f.held) out.push({ code: "hold", message: "Un blocage posé par Sentinelle est en place : il doit d'abord être levé par un responsable." });
  if (f.openAlerts > 0) out.push({ code: "open_alert", message: "Une alerte est ouverte sur ce virement : traitez-la d'abord." });
  if (!f.account) out.push({ code: "unknown_account", message: "L'IBAN de ce virement n'est pas dans la fiche du tiers." });
  else if (f.account.verification === "callback_failed") out.push({ code: "callback_failed", message: "Le contre-appel a démenti cet IBAN : ne payez pas sur ce compte." });
  else if (!VERIFIED.includes(f.account.verification)) {
    const ageHours = (Date.parse(f.now) - Date.parse(f.account.createdAt)) / 3_600_000;
    if (ageHours < WAITING_HOURS)
      out.push({ code: "waiting_period", message: `Cet IBAN a été ajouté il y a moins de ${WAITING_HOURS} h et n'est pas vérifié : faites un contre-appel au numéro connu, ou attendez ${Math.ceil(WAITING_HOURS - ageHours)} h.` });
  }
  return out;
}
