import { describe, expect, it } from "vitest";
import { FecError, batches, parseAmount, parseDate, parseFec } from "@/lib/fec";

const HEADER = ["JournalCode", "EcritureDate", "CompteNum", "CompteLib", "CompAuxNum", "CompAuxLib", "Debit", "Credit"].join("\t");
const row = (...cells: string[]) => cells.join("\t");

describe("parseAmount", () => {
  it("lit les formats français et anglais", () => {
    expect(parseAmount("1 234,56")).toBe(1234.56);
    expect(parseAmount("1.234,56")).toBe(1234.56);
    expect(parseAmount("1234.56")).toBe(1234.56);
    expect(parseAmount('"12,00"')).toBe(12);
  });
  it("renvoie 0 pour une valeur vide ou illisible", () => {
    expect(parseAmount(undefined)).toBe(0);
    expect(parseAmount("abc")).toBe(0);
  });
});

describe("parseDate", () => {
  it("accepte AAAAMMJJ, ISO et JJ/MM/AAAA", () => {
    expect(parseDate("20261205")).toBe("2026-12-05");
    expect(parseDate("2026-12-05T10:00:00")).toBe("2026-12-05");
    expect(parseDate("05/12/2026")).toBe("2026-12-05");
  });
  it("refuse le reste", () => {
    expect(parseDate("5 déc.")).toBeNull();
    expect(parseDate(undefined)).toBeNull();
  });
});

describe("parseFec", () => {
  it("regroupe les écritures 401 par fournisseur et ignore les à-nouveaux", async () => {
    const text = [
      HEADER,
      row("AN", "20260101", "401000", "Fournisseurs", "F001", "Fournisseur A", "0", "999"),
      row("HA", "20260110", "401000", "Fournisseurs", "F001", "Fournisseur A", "0", "1200,00"),
      row("BQ", "20260210", "401000", "Fournisseurs", "F001", "Fournisseur A", "1200,00", "0"),
      row("HA", "20260115", "401000", "Fournisseurs", "F002", "Fournisseur B", "0", "300"),
      row("VT", "20260120", "411000", "Clients", "C001", "Client", "500", "0"),
    ].join("\n");
    const parsed = await parseFec(text);
    expect(parsed.suppliers).toHaveLength(2);
    const a = parsed.suppliers.find((s) => s.auxNum === "F001")!;
    expect(a.invoices).toBe(1);
    expect(a.payments).toEqual([["2026-02-10", 1200]]);
    expect(parsed.invoices).toBe(2);
    expect(parsed.payments).toBe(1);
    expect(parsed.paid).toBe(1200);
    expect(parsed.from).toBe("2026-01-10");
    expect(parsed.to).toBe("2026-02-10");
    expect(parsed.truncated).toBe(false);
  });

  it("lit le format Montant + Sens et le séparateur barre verticale", async () => {
    const text = ["JournalCode|EcritureDate|CompteNum|CompAuxLib|Montant|Sens", "BQ|20260301|401|Fournisseur C|50,5|D"].join("\n");
    const parsed = await parseFec(text);
    expect(parsed.suppliers[0]).toMatchObject({ name: "Fournisseur C", payments: [["2026-03-01", 50.5]] });
  });

  it("refuse un fichier sans les colonnes du FEC", async () => {
    await expect(parseFec("a;b;c\n1;2;3")).rejects.toBeInstanceOf(FecError);
  });

  it("signale un FEC sans compte fournisseur", async () => {
    await expect(parseFec([HEADER, row("VT", "20260120", "411000", "Clients", "C001", "Client", "500", "0")].join("\n"))).rejects.toThrow(
      /401/,
    );
  });
});

describe("batches", () => {
  it("coupe la liste en lots de 300 au plus", () => {
    const list = Array.from({ length: 650 }, () => ({ payments: [] as unknown[] }));
    expect(batches(list).map((b) => b.length)).toEqual([300, 300, 50]);
  });
  it("coupe aussi quand les règlements dépassent 15 000", () => {
    const big = { payments: Array.from({ length: 10_000 }) };
    expect(batches([big, big]).map((b) => b.length)).toEqual([1, 1]);
  });
});
