/**
 * LECTURE DU FEC (fichier des écritures comptables) — fonctions pures, sans dépendance
 * au navigateur ni au serveur : le fichier est lu dans le navigateur (rien n'est envoyé
 * avant l'aperçu), seuls les fournisseurs (comptes 401) et leurs règlements sont gardés.
 */
export const MAX_BYTES = 21 * 1024 * 1024; // « environ 20 Mo »
export const MAX_SUPPLIERS = 2000;
export const MAX_PAYMENTS = 500;
const OPENING_JOURNALS = new Set(["AN", "RAN", "ANO"]); // à-nouveaux : soldes reportés, pas des factures ni des règlements

/** Un fournisseur trouvé dans le FEC : règlements [date ISO, montant]. */
export type FecSupplier = { auxNum?: string; name: string; invoices: number; payments: [string, number][] };
export type Parsed = {
  suppliers: FecSupplier[];
  lines: number;
  invoices: number;
  payments: number;
  paid: number;
  from: string | null;
  to: string | null;
  truncated: boolean;
};

/** Erreur attendue (fichier non reconnu) : son message s'affiche tel quel. */
export class FecError extends Error {}

/** « 1 234,56 », « 1234.56 », « "12,00" » → nombre (0 si illisible). */
export function parseAmount(raw: string | undefined) {
  if (!raw) return 0;
  let s = raw.replace(/[\s "]/g, "");
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  const n = Number.parseFloat(s);
  return Number.isFinite(n) ? n : 0;
}

/** « 20261205 », « 2026-12-05… » ou « 05/12/2026 » → « 2026-12-05 » (null si illisible). */
export function parseDate(raw: string | undefined) {
  const s = (raw ?? "").trim();
  let m = /^(\d{4})(\d{2})(\d{2})$/.exec(s) ?? /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : null;
}

/** Analyse le texte du FEC (séparateur tabulation, barre verticale ou point-virgule). */
export async function parseFec(text: string, onProgress: (p: number) => void = () => {}): Promise<Parsed> {
  const lines = text.replace(/^﻿/, "").split(/\r?\n/);
  const header = lines[0] ?? "";
  const sep = ["\t", "|", ";"].map((c) => [c, header.split(c).length] as const).sort((a, b) => b[1] - a[1])[0][0];
  const cols = header.split(sep).map((h) => h.trim().replace(/^"|"$/g, "").toLowerCase());
  const col = (name: string) => cols.indexOf(name.toLowerCase());
  const c = {
    journal: col("JournalCode"),
    date: col("EcritureDate"),
    compte: col("CompteNum"),
    compteLib: col("CompteLib"),
    auxNum: col("CompAuxNum"),
    auxLib: col("CompAuxLib"),
    debit: col("Debit"),
    credit: col("Credit"),
    montant: col("Montant"),
    sens: col("Sens"),
  };
  const amounts = (c.debit >= 0 && c.credit >= 0) || (c.montant >= 0 && c.sens >= 0);
  if (c.compte < 0 || c.date < 0 || !amounts) {
    throw new FecError(
      "Ce fichier ne ressemble pas à un FEC : les colonnes CompteNum, EcritureDate, Debit et Credit sont introuvables. Demandez à votre expert-comptable l'export « FEC » de votre logiciel.",
    );
  }

  type Acc = { auxNum?: string; name: string; invoices: number; payments: [string, number][] };
  const groups = new Map<string, Acc>();
  let from: string | null = null;
  let to: string | null = null;
  let invoices = 0;
  const STEP = 20000;

  for (let i = 1; i < lines.length; i++) {
    if (i % STEP === 0) {
      onProgress(i / lines.length);
      await new Promise((r) => setTimeout(r, 0)); // laisse respirer l'interface
    }
    const line = lines[i];
    if (!line) continue;
    const f = line.split(sep).map((v) => v.trim().replace(/^"|"$/g, ""));
    const compte = f[c.compte] ?? "";
    if (!compte.startsWith("401")) continue;
    if (c.journal >= 0 && OPENING_JOURNALS.has((f[c.journal] ?? "").toUpperCase())) continue;
    const date = parseDate(f[c.date]);
    if (!date) continue;

    let debit = 0;
    let credit = 0;
    if (c.debit >= 0) {
      debit = parseAmount(f[c.debit]);
      credit = parseAmount(f[c.credit]);
    } else {
      const m = Math.abs(parseAmount(f[c.montant]));
      if ((f[c.sens] ?? "").toUpperCase().startsWith("D")) debit = m;
      else credit = m;
    }
    if (!debit && !credit) continue;

    const auxNum = c.auxNum >= 0 ? f[c.auxNum] || undefined : undefined;
    const auxLib = c.auxLib >= 0 ? f[c.auxLib] : "";
    const compteLib = c.compteLib >= 0 ? f[c.compteLib] : "";
    // Regroupement : compte auxiliaire, sinon libellé auxiliaire, sinon compte 401 détaillé
    const name = (auxLib || (/^401\d*[1-9]/.test(compte) ? compteLib : "") || auxNum || "").slice(0, 200);
    const key = auxNum ? `n:${auxNum}` : auxLib ? `l:${auxLib.toUpperCase()}` : /^401\d*[1-9]/.test(compte) ? `c:${compte}` : "";
    if (!key || !name) continue;

    if (!from || date < from) from = date;
    if (!to || date > to) to = date;
    let g = groups.get(key);
    if (!g) groups.set(key, (g = { auxNum, name, invoices: 0, payments: [] }));
    if (credit > 0) {
      g.invoices++;
      invoices++;
    }
    if (debit > 0) g.payments.push([date, Math.round(debit * 100) / 100]);
  }
  onProgress(1);

  if (!groups.size)
    throw new FecError("Aucun compte fournisseur (401) trouvé dans ce fichier. Vérifiez qu'il s'agit bien du FEC complet de l'exercice.");

  let truncated = groups.size > MAX_SUPPLIERS;
  const suppliers = [...groups.values()]
    .sort((a, b) => b.payments.length - a.payments.length)
    .slice(0, MAX_SUPPLIERS)
    .map((g) => {
      if (g.payments.length > MAX_PAYMENTS) truncated = true;
      // On garde les règlements les plus récents
      const payments = g.payments.sort((a, b) => b[0].localeCompare(a[0])).slice(0, MAX_PAYMENTS);
      return { auxNum: g.auxNum?.slice(0, 40), name: g.name, invoices: g.invoices, payments };
    });
  const payments = suppliers.reduce((t, s) => t + s.payments.length, 0);
  const paid = suppliers.reduce((t, s) => t + s.payments.reduce((u, [, a]) => u + a, 0), 0);
  return { suppliers, lines: lines.length - 1, invoices, payments, paid, from, to, truncated };
}

/** Lots de taille raisonnable pour rester sous la limite d'envoi des actions serveur. */
export function batches<T extends { payments: unknown[] }>(list: T[]) {
  const out: T[][] = [];
  let cur: T[] = [];
  let weight = 0;
  for (const s of list) {
    if (cur.length && (cur.length >= 300 || weight + s.payments.length > 15000)) {
      out.push(cur);
      cur = [];
      weight = 0;
    }
    cur.push(s);
    weight += s.payments.length;
  }
  if (cur.length) out.push(cur);
  return out;
}
