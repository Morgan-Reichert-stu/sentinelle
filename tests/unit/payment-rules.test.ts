import { describe, expect, it } from "vitest";
import { paymentBlockers, type PaymentFacts } from "@/core/payments/rules";

const now = "2026-12-06T10:00:00.000Z";
const ok: PaymentFacts = {
  status: "pending_approval",
  amount: 4000,
  requestedBy: "m-accountant",
  approver: { memberId: "m-manager", role: "manager", approvalLimit: 10000, canApprove: true },
  account: { createdAt: "2026-01-01T00:00:00.000Z", verification: "unverified" },
  openAlerts: 0,
  held: false,
  now,
};
const codes = (f: Partial<PaymentFacts>) => paymentBlockers({ ...ok, ...f }).map((b) => b.code);

describe("garde-fous avant la validation d'un virement", () => {
  it("aucun blocage : un responsable valide le virement d'un collègue vers un IBAN ancien", () => expect(codes({})).toEqual([]));
  it("jamais par la personne qui l'a saisi, ni sans auteur connu", () => {
    expect(codes({ requestedBy: "m-manager" })).toEqual(["same_person"]);
    expect(codes({ requestedBy: null })).toEqual(["same_person"]);
  });
  it("plafond de validation respecté, sauf pour le dirigeant", () => {
    expect(codes({ amount: 10000.01 })).toEqual(["limit"]);
    expect(codes({ amount: 50000, approver: { ...ok.approver, role: "owner", approvalLimit: 0 } })).toEqual([]);
  });
  it("rôle sans droit de validation", () => expect(codes({ approver: { ...ok.approver, canApprove: false } })).toContain("role"));
  it("un blocage des agents ou une alerte ouverte empêchent la validation", () => {
    expect(codes({ held: true })).toEqual(["hold"]);
    expect(codes({ openAlerts: 1 })).toEqual(["open_alert"]);
  });
  it("délai d'attente : IBAN récent non vérifié refusé, accepté après 72 h ou après un contre-appel", () => {
    expect(codes({ account: { createdAt: "2026-12-05T10:00:00.000Z", verification: "unverified" } })).toEqual(["waiting_period"]);
    expect(codes({ account: { createdAt: "2026-12-03T09:59:00.000Z", verification: "unverified" } })).toEqual([]);
    expect(codes({ account: { createdAt: "2026-12-06T09:00:00.000Z", verification: "callback_ok" } })).toEqual([]);
    expect(codes({ account: { createdAt: "2026-12-06T09:00:00.000Z", verification: "imported" } })).toEqual(["waiting_period"]);
  });
  it("contre-appel démenti : refus définitif, même pour un IBAN ancien", () => expect(codes({ account: { createdAt: "2020-01-01T00:00:00.000Z", verification: "callback_failed" } })).toEqual(["callback_failed"]));
  it("IBAN hors fiche du tiers", () => expect(codes({ account: null })).toEqual(["unknown_account"]));
  it("un virement déjà traité ne se valide pas", () => expect(codes({ status: "approved" })).toEqual(["status"]));
  it("tous les blocages sont listés ensemble", () => expect(codes({ requestedBy: "m-manager", held: true, openAlerts: 2 })).toEqual(["same_person", "hold", "open_alert"]));
});
