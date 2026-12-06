import { describe, expect, it } from "vitest";
import { composeChunks, DIMENSIONS, situationQuery, type ContextFacts } from "@/core/context/compose";

const facts = (over: Partial<ContextFacts> = {}): ContextFacts => ({
  now: new Date("2026-12-06T10:00:00Z"),
  org: { name: "Nova Services", siren: "912345675", vat: "FR32912345675", address: "18 rue de la République, 69002 Lyon", country: "FR", website: null, emailDomains: ["nova-services.fr"], certificationLevel: 2, registryVerified: true, representativeVerified: false, description: null, paymentTerms: "30 jours fin de mois.", securityPolicy: null, alertThreshold: 40, kind: "company" },
  registry: { legalForm: "SAS", activity: "Conseil", createdOn: "2019-03-12", source: "demo" },
  directory: null,
  legal: { severity: "warning", summary: "Redressement judiciaire (01/12/2026)", simulated: false },
  vat: { status: "valid" },
  counterparties: { suppliers: 8, customers: 6, trusted: 10, suspicious: 1 },
  topSuppliers: [{ name: "Transports Rapides du Rhône", payments: 4, total: 60000, median: 15000 }],
  payments: { count90: 5, total90: 22332, median90: 1180, max90: 18400, foreignIban90: 0, pending: 3 },
  invoices: { received90: 14, issued90: 24, einvoice90: 2, overdueIssued: 1 },
  ownAccounts: { count: 1, verified: 1, countries: ["FR"] },
  team: { active: 3, roles: { owner: 1, accountant: 2 }, approvers: [{ name: "Camille Laurent", role: "owner", limit: 0 }], absences30: [{ name: "Camille Laurent", kind: "absence", from: "2026-12-02T00:00:00Z", to: "2026-12-14T00:00:00Z" }] },
  network: { suppliersLinked: 2, customersLinked: 0, certifiedSuppliers: 1 },
  security: { alerts90: 3, open: 1, fraud90: 1, byCategory: { ceo_fraud: 2, fake_rib: 1 }, attackTypes: [{ id: "ATK-02", name: "Fraude au président", count: 2 }], lookalikes: 2, trainedMembers: 2, trainings90: 4 },
  retentionDays: 90,
  ...over,
});

describe("contexte client : mise en fiches", () => {
  const chunks = composeChunks(facts());
  it("couvre les 8 dimensions, clés uniques et stables", () => {
    expect(new Set(chunks.map((c) => c.dimension))).toEqual(new Set(DIMENSIONS.map((d) => d.id)));
    expect(new Set(chunks.map((c) => c.key)).size).toBe(chunks.length);
    expect(composeChunks(facts()).map((c) => c.key)).toEqual(chunks.map((c) => c.key));
  });
  it("chaque fiche a une source et un texte sans valeur vide", () => {
    for (const c of chunks) {
      expect(c.source.length, c.key).toBeGreaterThan(3);
      expect(c.body, c.key).not.toMatch(/undefined|null|NaN|\.\./);
    }
  });
  it("aucun IBAN dans les fiches", () => {
    for (const c of chunks) expect(c.body, c.key).not.toMatch(/\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){3,}/);
  });
  it("faits utiles au jugement : absence en cours, procédure collective, tout en France", () => {
    const body = (k: string) => chunks.find((c) => c.key === k)!.body;
    expect(body("equipe.absences")).toContain("Camille Laurent absent(e) jusqu'au");
    expect(body("juridique.annonces")).toContain("administrateur judiciaire");
    expect(body("finances.paiements")).toContain("un IBAN étranger est inhabituel");
    expect(body("finances.paiements")).toContain("30 jours fin de mois.");
    expect(body("securite.surveillance")).toContain("2 domaines sosies");
  });
  it("facture électronique : date selon la taille", () => {
    expect(chunks.find((c) => c.key === "conformite.facture_electronique")!.body).toContain("PME et TPE au 1er septembre 2027 (dans 269 jours)");
    const eti = composeChunks(facts({ directory: { nafCode: "70.22Z", sizeCategory: "ETI", employeesBand: null, city: null } }));
    expect(eti.find((c) => c.key === "conformite.facture_electronique")!.body).toContain("grandes entreprises et ETI");
  });
  it("entreprise vide : des fiches lisibles quand même", () => {
    const empty = composeChunks(facts({ registry: null, legal: null, vat: null, topSuppliers: [], payments: { count90: 0, total90: 0, median90: 0, max90: 0, foreignIban90: 0, pending: 0 }, team: { active: 1, roles: { owner: 1 }, approvers: [], absences30: [] } }));
    expect(empty.find((c) => c.key === "finances.paiements")!.body).toBe("Aucun paiement enregistré sur 90 jours. Conditions de paiement affichées : 30 jours fin de mois.");
    expect(empty.some((c) => c.key === "activite.fournisseurs")).toBe(false);
  });
});

describe("contexte client : question tirée d'une situation", () => {
  it("jamais le texte du mail : seulement tiers, personne visée et type", () => {
    expect(situationQuery({ kind: "payment", counterpartyName: "TRR", amount: 5000, foreignIban: true })).toBe("TRR paiement montant fournisseur étranger habituel");
    expect(situationQuery({ kind: "email", claimedMemberName: "Camille Laurent" })).toBe("Camille Laurent absence valider domaine messagerie");
    expect(situationQuery({ kind: "email", counterpartyName: "TRR", riskCodes: ["message.bank_change_request", "domain.lookalike", "iban.foreign_country"] })).toBe("TRR domaine messagerie compte RIB sosie");
  });
});
