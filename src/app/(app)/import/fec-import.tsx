"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Check, Copy, FileText, Loader2, Lock, Mail, RotateCcw, Send, ShieldCheck, Upload, UserPlus } from "lucide-react";
import { Badge, Button, FormError, Input, Section, cn } from "@/components/ui";
import { LevelBadge } from "@/components/network/level-badge";
import { eur, eurRound } from "@/lib/format";
import { importFec, inviteSuppliers, type FecSupplierInput, type ImportedSupplier, type ImportResult, type InviteResult } from "./actions";

// =============================================================================
// Lecture du FEC — 100 % dans le navigateur
// =============================================================================
const MAX_BYTES = 21 * 1024 * 1024; // « environ 20 Mo »
const MAX_SUPPLIERS = 2000;
const MAX_PAYMENTS = 500;
const OPENING_JOURNALS = new Set(["AN", "RAN", "ANO"]); // à-nouveaux : soldes reportés, pas des factures ni des règlements

type Parsed = { suppliers: FecSupplierInput[]; lines: number; invoices: number; payments: number; paid: number; from: string | null; to: string | null; truncated: boolean };

class FecError extends Error {}

function parseAmount(raw: string | undefined) {
  if (!raw) return 0;
  let s = raw.replace(/[\s "]/g, "");
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  const n = Number.parseFloat(s);
  return Number.isFinite(n) ? n : 0;
}

function parseDate(raw: string | undefined) {
  const s = (raw ?? "").trim();
  let m = /^(\d{4})(\d{2})(\d{2})$/.exec(s) ?? /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : null;
}

async function readFile(file: File, onProgress: (p: number) => void): Promise<string> {
  const buffer = await new Promise<ArrayBuffer>((resolve, reject) => {
    const reader = new FileReader();
    reader.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(new FecError("Lecture du fichier impossible."));
    reader.readAsArrayBuffer(file);
  });
  // Les FEC sont souvent en ISO-8859-1 / Windows-1252 : on essaie UTF-8 d'abord.
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(buffer);
  } catch {
    return new TextDecoder("windows-1252").decode(buffer);
  }
}

async function parseFec(text: string, onProgress: (p: number) => void): Promise<Parsed> {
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
    throw new FecError("Ce fichier ne ressemble pas à un FEC : les colonnes CompteNum, EcritureDate, Debit et Credit sont introuvables. Demandez à votre expert-comptable l'export « FEC » de votre logiciel.");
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

  if (!groups.size) throw new FecError("Aucun compte fournisseur (401) trouvé dans ce fichier. Vérifiez qu'il s'agit bien du FEC complet de l'exercice.");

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
function batches(list: FecSupplierInput[]) {
  const out: FecSupplierInput[][] = [];
  let cur: FecSupplierInput[] = [];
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

const monthYear = (d: string | null) => (d ? new Date(d).toLocaleDateString("fr-FR", { month: "long", year: "numeric" }) : "");
const plural = (n: number, one: string, many: string) => `${n.toLocaleString("fr-FR")} ${n > 1 ? many : one}`;

// =============================================================================
// Écran
// =============================================================================
type Phase =
  | { step: "idle" }
  | { step: "reading"; label: string; progress: number; fileName: string }
  | { step: "preview"; fileName: string; parsed: Parsed }
  | { step: "sending"; fileName: string; parsed: Parsed; progress: number }
  | { step: "done"; fileName: string; parsed: Parsed; result: Extract<ImportResult, { ok: true }> };

export function FecImport({ canInvite }: { canInvite: boolean }) {
  const [phase, setPhase] = useState<Phase>({ step: "idle" });
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File) {
    setError(null);
    if (file.size > MAX_BYTES) {
      setError("Fichier trop volumineux : 20 Mo au maximum. Si votre FEC est plus gros, demandez un export par exercice.");
      return;
    }
    if (!file.size) {
      setError("Ce fichier est vide.");
      return;
    }
    try {
      setPhase({ step: "reading", label: "Lecture du fichier…", progress: 0, fileName: file.name });
      const text = await readFile(file, (p) => setPhase({ step: "reading", label: "Lecture du fichier…", progress: p * 0.3, fileName: file.name }));
      const parsed = await parseFec(text, (p) => setPhase({ step: "reading", label: "Analyse des écritures…", progress: 0.3 + p * 0.7, fileName: file.name }));
      setPhase({ step: "preview", fileName: file.name, parsed });
    } catch (e) {
      setPhase({ step: "idle" });
      setError(e instanceof FecError ? e.message : "Ce fichier n'a pas pu être lu. Vérifiez qu'il s'agit bien d'un FEC (texte séparé par des tabulations ou des barres verticales).");
    }
  }

  async function tryDemo() {
    setError(null);
    try {
      const res = await fetch("/demo/FEC-nova-services.txt");
      if (!res.ok) throw new Error();
      const blob = await res.blob();
      await handleFile(new File([blob], "FEC-nova-services.txt", { type: "text/plain" }));
    } catch {
      setError("Le fichier de démo n'a pas pu être chargé.");
    }
  }

  async function send() {
    if (phase.step !== "preview") return;
    const { parsed, fileName } = phase;
    setError(null);
    const parts = batches(parsed.suppliers);
    const merged: Extract<ImportResult, { ok: true }> = { ok: true, found: 0, created: 0, matched: 0, payments: 0, paid: 0, suppliers: [] };
    try {
      for (let i = 0; i < parts.length; i++) {
        setPhase({ step: "sending", fileName, parsed, progress: i / parts.length });
        const res = await importFec({ suppliers: parts[i] });
        if (!res.ok) throw new FecError(res.error);
        merged.created += res.created;
        merged.payments += res.payments;
        merged.paid += res.paid;
        for (const s of res.suppliers) if (!merged.suppliers.some((m) => m.counterpartyId === s.counterpartyId)) merged.suppliers.push(s);
      }
    } catch (e) {
      setPhase({ step: "preview", fileName, parsed });
      setError(e instanceof FecError ? e.message : "L'import n'a pas abouti. Réessayez dans un instant.");
      return;
    }
    merged.found = merged.suppliers.length;
    merged.matched = merged.found - merged.created;
    merged.suppliers.sort((a, b) => b.paid - a.paid);
    setPhase({ step: "done", fileName, parsed, result: merged });
    toast.success(`${plural(merged.found, "fournisseur importé", "fournisseurs importés")}.`);
  }

  const reset = () => {
    setPhase({ step: "idle" });
    setError(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div className="space-y-6">
      <PrivacyNote />
      <FormError message={error} />

      {phase.step === "idle" && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const file = e.dataTransfer.files[0];
            if (file) void handleFile(file);
          }}
          className={cn(
            "flex flex-col items-center justify-center rounded-2xl border-2 border-dashed bg-card px-6 py-12 text-center transition",
            dragging ? "border-brand-500 bg-brand-50" : "border-border",
          )}
        >
          <div className="mb-4 rounded-2xl bg-brand-50 p-3.5 text-brand-600">
            <Upload className="h-6 w-6" />
          </div>
          <h2 className="text-base font-semibold">Déposez votre FEC ici</h2>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            Le « fichier des écritures comptables » : votre expert-comptable l&apos;a toujours. Fichier texte, 20 Mo au maximum.
          </p>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row">
            <Button onClick={() => inputRef.current?.click()}>
              <FileText className="h-4 w-4" /> Choisir un fichier
            </Button>
            <Button variant="secondary" onClick={() => void tryDemo()}>
              Essayer avec le fichier de démo
            </Button>
          </div>
          <input
            ref={inputRef}
            type="file"
            accept=".txt,.csv,.tsv,.fec,text/plain,text/csv"
            className="sr-only"
            aria-label="Choisir le fichier FEC"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleFile(file);
            }}
          />
        </div>
      )}

      {phase.step === "reading" && <Progress title={phase.fileName} label={phase.label} value={phase.progress} />}

      {(phase.step === "preview" || phase.step === "sending") && (
        <Section
          title="Voici ce qui sera envoyé à Sentinelle"
          description={`${phase.fileName} · ${plural(phase.parsed.lines, "écriture lue", "écritures lues")} sur votre ordinateur`}
          icon={<FileText />}
        >
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Fournisseurs" value={phase.parsed.suppliers.length.toLocaleString("fr-FR")} />
            <Stat label="Factures reçues" value={phase.parsed.invoices.toLocaleString("fr-FR")} />
            <Stat label="Règlements" value={phase.parsed.payments.toLocaleString("fr-FR")} />
            <Stat label="Total payé" value={eurRound(phase.parsed.paid)} />
          </div>
          {phase.parsed.from && (
            <p className="mt-3 text-sm text-muted-foreground">
              Période : de {monthYear(phase.parsed.from)} à {monthYear(phase.parsed.to)}.
            </p>
          )}
          {phase.parsed.truncated && (
            <p className="mt-2 text-sm text-amber-800">
              Fichier très volumineux : on garde les {MAX_SUPPLIERS.toLocaleString("fr-FR")} fournisseurs les plus actifs et leurs {MAX_PAYMENTS} derniers règlements.
            </p>
          )}
          <p className="mt-3 text-sm text-muted-foreground">
            Seuls le nom de chaque fournisseur, son numéro de compte auxiliaire et la date et le montant de vos règlements sont envoyés. Vos ventes, salaires et
            autres écritures restent sur votre ordinateur.
          </p>
          {phase.step === "sending" ? (
            <div className="mt-5">
              <Progress label="Import en cours…" value={phase.progress} bare />
            </div>
          ) : (
            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <Button onClick={() => void send()}>
                <Upload className="h-4 w-4" /> Importer mes fournisseurs
              </Button>
              <Button variant="ghost" onClick={reset}>
                Choisir un autre fichier
              </Button>
            </div>
          )}
        </Section>
      )}

      {phase.step === "done" && <Results result={phase.result} parsed={phase.parsed} canInvite={canInvite} onReset={reset} />}
    </div>
  );
}

function PrivacyNote() {
  return (
    <div className="flex items-start gap-3 rounded-2xl border bg-emerald-50/60 p-4 text-sm text-emerald-900">
      <Lock className="mt-0.5 h-4 w-4 shrink-0" />
      <p>
        <strong>Votre fichier ne quitte pas votre ordinateur.</strong> Il est lu directement dans votre navigateur ; seuls vos fournisseurs et les montants de vos
        règlements sont envoyés à Sentinelle, pour apprendre vos habitudes de paiement.
      </p>
    </div>
  );
}

function Progress({ title, label, value, bare }: { title?: string; label: string; value: number; bare?: boolean }) {
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100);
  const body = (
    <div>
      <div className="mb-2 flex items-center justify-between text-sm">
        <span className="flex items-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin text-brand-600" /> {label}
        </span>
        <span className="tabular-nums text-muted-foreground">{pct} %</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
        <div className="h-full rounded-full bg-brand-600 transition-[width]" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
  if (bare) return body;
  return <Section title={title ?? "Import"}>{body}</Section>;
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: "green" | "amber" }) {
  return (
    <div className="rounded-xl border bg-background p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={cn("mt-0.5 text-lg font-semibold tabular-nums", tone === "green" && "text-emerald-700", tone === "amber" && "text-amber-700")}>{value}</p>
    </div>
  );
}

// =============================================================================
// Résultats + invitation groupée
// =============================================================================
function Results({ result, parsed, canInvite, onReset }: { result: Extract<ImportResult, { ok: true }>; parsed: Parsed; canInvite: boolean; onReset: () => void }) {
  const [suppliers, setSuppliers] = useState(result.suppliers);
  const certified = suppliers.filter((s) => s.network.state === "member");
  const invited = suppliers.filter((s) => s.network.state === "invited");
  const toInvite = suppliers.filter((s) => s.network.state === "none");

  const [selected, setSelected] = useState<Set<string>>(() => new Set(toInvite.filter((s) => s.email).map((s) => s.counterpartyId)));
  const [emails, setEmails] = useState<Record<string, string>>(() => Object.fromEntries(toInvite.map((s) => [s.counterpartyId, s.email ?? ""])));
  const [pending, setPending] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [sent, setSent] = useState<Extract<InviteResult, { ok: true }> | null>(null);

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const allSelected = toInvite.length > 0 && toInvite.every((s) => selected.has(s.counterpartyId));
  const missingEmail = toInvite.filter((s) => selected.has(s.counterpartyId) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((emails[s.counterpartyId] ?? "").trim()));

  async function invite() {
    setInviteError(null);
    if (!selected.size) return setInviteError("Cochez au moins un fournisseur.");
    if (missingEmail.length) return setInviteError(`Adresse email manquante ou invalide pour : ${missingEmail.map((s) => s.name).join(", ")}.`);
    setPending(true);
    const res = await inviteSuppliers({
      invites: toInvite.filter((s) => selected.has(s.counterpartyId)).map((s) => ({ counterpartyId: s.counterpartyId, email: emails[s.counterpartyId].trim() })),
    }).catch(() => ({ ok: false as const, error: "Les invitations n'ont pas pu être envoyées. Réessayez dans un instant." }));
    setPending(false);
    if (!res.ok) return setInviteError(res.error);
    setSent(res);
    const done = new Map(res.sent.map((s) => [s.counterpartyId, s.email]));
    setSuppliers((list) => list.map((s) => (done.has(s.counterpartyId) ? { ...s, network: { state: "invited", email: done.get(s.counterpartyId)! } } : s)));
    setSelected(new Set());
    if (res.sent.length) toast.success(`${plural(res.sent.length, "invitation créée", "invitations créées")}.`);
  }

  return (
    <div className="space-y-6">
      <Section
        title="Import terminé"
        description={parsed.from ? `Vos règlements de ${monthYear(parsed.from)} à ${monthYear(parsed.to)}.` : undefined}
        icon={<Check />}
        action={
          <Button variant="ghost" onClick={onReset} className="h-9 px-3">
            <RotateCcw className="h-4 w-4" /> Nouvel import
          </Button>
        }
      >
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <Stat label="Fournisseurs trouvés" value={result.found.toLocaleString("fr-FR")} />
          <Stat label="Déjà connus" value={result.matched.toLocaleString("fr-FR")} />
          <Stat label="Nouveaux" value={result.created.toLocaleString("fr-FR")} />
          <Stat label="Règlements importés" value={result.payments.toLocaleString("fr-FR")} />
          <Stat label="Total payé sur la période" value={eurRound(result.paid)} />
        </div>
        <p className="mt-3 text-sm text-muted-foreground">
          Sentinelle connaît maintenant vos habitudes de paiement : un montant ou un rythme inhabituel sera signalé. Réimporter le même fichier remplace l&apos;import
          précédent, sans doublon.
        </p>
      </Section>

      <Section title="Vos fournisseurs sur le Réseau Sentinelle" icon={<ShieldCheck />}>
        <p className="text-lg font-semibold">
          <span className="text-emerald-700">{plural(certified.length, "déjà certifié", "déjà certifiés")}</span>
          <span className="mx-2 text-muted-foreground">·</span>
          <span className="text-amber-700">{toInvite.length.toLocaleString("fr-FR")} à inviter</span>
          {invited.length > 0 && (
            <>
              <span className="mx-2 text-muted-foreground">·</span>
              <span className="text-muted-foreground">{plural(invited.length, "invitation en cours", "invitations en cours")}</span>
            </>
          )}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          Un fournisseur certifié ne peut plus être usurpé : son domaine et son IBAN sont vérifiés, et un faux changement de RIB est repéré tout de suite.
        </p>

        {certified.length > 0 && (
          <details className="mt-4 rounded-xl border">
            <summary className="cursor-pointer px-4 py-3 text-sm font-medium">Voir les fournisseurs certifiés ({certified.length})</summary>
            <ul className="divide-y border-t">
              {certified.map((s) => (
                <li key={s.counterpartyId} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm">
                  <span className="min-w-0 truncate font-medium">{s.name}</span>
                  <span className="flex items-center gap-2">
                    <span className="tabular-nums text-muted-foreground">{eurRound(s.paid)}</span>
                    {s.network.state === "member" && <LevelBadge level={s.network.level} />}
                  </span>
                </li>
              ))}
            </ul>
          </details>
        )}
      </Section>

      {toInvite.length > 0 && (
        <Section
          title={`${plural(toInvite.length, "fournisseur n'est pas certifié", "de vos fournisseurs ne sont pas certifiés")} : invitez-les en un clic`}
          description="Le FEC ne contient pas d'adresse email : on reprend celles de vos contacts quand on les connaît. Complétez les autres."
          icon={<UserPlus />}
        >
          {!canInvite ? (
            <p className="text-sm text-muted-foreground">Seul un responsable ou un administrateur peut inviter vos fournisseurs.</p>
          ) : (
            <>
              <label className="mb-2 flex items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  className="size-4 accent-brand-600"
                  checked={allSelected}
                  onChange={() => setSelected(allSelected ? new Set() : new Set(toInvite.map((s) => s.counterpartyId)))}
                />
                Tout sélectionner
              </label>
              <ul className="divide-y rounded-xl border">
                {toInvite.map((s) => (
                  <SupplierRow
                    key={s.counterpartyId}
                    s={s}
                    checked={selected.has(s.counterpartyId)}
                    email={emails[s.counterpartyId] ?? ""}
                    onToggle={() => toggle(s.counterpartyId)}
                    onEmail={(v) => {
                      setEmails((e) => ({ ...e, [s.counterpartyId]: v }));
                      if (v && !selected.has(s.counterpartyId)) toggle(s.counterpartyId);
                    }}
                  />
                ))}
              </ul>
              <div className="mt-4 space-y-3">
                <FormError message={inviteError} />
                <Button onClick={() => void invite()} disabled={pending || !selected.size} className="w-full sm:w-auto">
                  {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  Inviter les fournisseurs sélectionnés{selected.size ? ` (${selected.size})` : ""}
                </Button>
              </div>
            </>
          )}
        </Section>
      )}

      {sent && <SentLinks sent={sent} />}

      <p className="text-sm text-muted-foreground">
        Retrouvez tous vos fournisseurs dans{" "}
        <Link href="/partenaires" className="font-medium text-brand-700 underline-offset-2 hover:underline">
          Partenaires
        </Link>
        .
      </p>
    </div>
  );
}

function SupplierRow({ s, checked, email, onToggle, onEmail }: { s: ImportedSupplier; checked: boolean; email: string; onToggle: () => void; onEmail: (v: string) => void }) {
  const id = `email-${s.counterpartyId}`;
  return (
    <li className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:gap-4">
      <label className="flex min-w-0 flex-1 items-center gap-3">
        <input type="checkbox" className="size-4 shrink-0 accent-brand-600" checked={checked} onChange={onToggle} aria-label={`Inviter ${s.name}`} />
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium">{s.name}</span>
          <span className="block text-xs text-muted-foreground">
            {plural(s.payments, "règlement", "règlements")} · {eur(s.paid)}
            {s.matchedBy === "created" && (
              <span className="ml-2">
                <Badge tone="blue">Nouveau</Badge>
              </span>
            )}
          </span>
        </span>
      </label>
      <div className="relative sm:w-72">
        <label htmlFor={id} className="sr-only">
          Adresse email de {s.name}
        </label>
        <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <Input id={id} type="email" inputMode="email" autoComplete="off" placeholder="compta@fournisseur.fr" value={email} onChange={(e) => onEmail(e.target.value)} className="pl-9" />
      </div>
    </li>
  );
}

function SentLinks({ sent }: { sent: Extract<InviteResult, { ok: true }> }) {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = async (link: string) => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${link}`);
      setCopied(link);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      toast.error("Copie impossible : sélectionnez le lien à la main.");
    }
  };
  return (
    <Section title="Invitations créées" description="Démo : les mails ne partent pas. Ouvrez un lien en navigation privée pour jouer le fournisseur." icon={<Send />}>
      {sent.sent.length > 0 && (
        <ul className="divide-y rounded-xl border">
          {sent.sent.map((s) => (
            <li key={s.counterpartyId} className="flex flex-col gap-2 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
              <span className="min-w-0">
                <span className="block truncate font-medium">{s.name}</span>
                <span className="block truncate text-xs text-muted-foreground">{s.email}</span>
              </span>
              <span className="flex items-center gap-2">
                <a href={s.link} target="_blank" rel="noreferrer" className="max-w-[16rem] truncate font-mono text-xs text-brand-700 hover:underline">
                  {s.link}
                </a>
                <Button variant="secondary" className="h-8 px-3" onClick={() => void copy(s.link)} aria-label={`Copier le lien pour ${s.name}`}>
                  {copied === s.link ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                </Button>
              </span>
            </li>
          ))}
        </ul>
      )}
      {sent.skipped.length > 0 && (
        <p className="mt-3 text-sm text-muted-foreground">
          Non renvoyées (invitation déjà en cours) : {sent.skipped.map((s) => s.name).join(", ")}.
        </p>
      )}
    </Section>
  );
}
