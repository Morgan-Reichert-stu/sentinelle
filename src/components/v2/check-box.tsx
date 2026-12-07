"use client";

import { useId, useState } from "react";
import { Sign, type SignKind } from "./kit";

/**
 * Vérification en direct (vraie API publique /api/try, sans compte, rien n'est enregistré).
 * Psychologie : un message de menace n'agit que s'il donne aussitôt un moyen d'agir (méta-analyse Tannenbaum et al., 2015).
 * Le premier geste proposé sur la page est donc une action, pas une peur.
 */
type Result = { verdict: "ok" | "caution" | "danger"; title: string; display: string; reasons: { tone: "ok" | "warn" | "bad"; text: string }[] };
const KIND: Record<Result["verdict"], SignKind> = { ok: "safe", caution: "care", danger: "stop" };
const WORD: Record<Result["verdict"], string> = { ok: "Rien d'anormal", caution: "Prudence", danger: "Stop" };
const BOX: Record<Result["verdict"], string> = {
  ok: "border-(--v2-green) bg-(--v2-green-bg)",
  caution: "border-(--v2-amber) bg-(--v2-amber-bg)",
  danger: "border-(--v2-red) bg-(--v2-red-bg)",
};

export function CheckBox() {
  const id = useId();
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<Result | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const v = q.trim();
    if (v.length < 3) {
      setErr("Collez un IBAN, une adresse mail, un numéro ou un site.");
      return;
    }
    setBusy(true);
    setErr(null);
    setRes(null);
    try {
      const r = await fetch("/api/try", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ q: v }) });
      const data = await r.json();
      if (!r.ok) setErr(data.error ?? "Vérification indisponible pour l'instant.");
      else setRes(data as Result);
    } catch {
      setErr("Vérification indisponible pour l'instant.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-xl border-2 border-(--v2-ink) bg-white p-5 shadow-[6px_6px_0_var(--v2-ink)] sm:p-6">
      <form onSubmit={submit} noValidate>
        <label htmlFor={`${id}-q`} className="block text-lg font-extrabold">Un doute&nbsp;? Vérifiez-le ici.</label>
        <p id={`${id}-h`} className="mt-1 text-base text-(--v2-ink-2)">Un IBAN, une adresse mail, un numéro ou un site. Sans compte, rien n&apos;est enregistré.</p>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input
            id={`${id}-q`}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-describedby={`${id}-h${err ? ` ${id}-e` : ""}`}
            aria-invalid={err ? true : undefined}
            autoComplete="off"
            spellCheck={false}
            className="v2-mono min-h-12 w-full min-w-0 flex-1 rounded-lg border-2 border-(--v2-ink-2) bg-white px-4 text-base text-(--v2-ink) placeholder:text-(--v2-ink-2)"
            placeholder="Collez ici"
          />
          <button type="submit" disabled={busy} className="v2-anim min-h-12 shrink-0 rounded-lg bg-(--v2-blue) px-6 text-base font-bold text-white hover:bg-[#143d80] disabled:opacity-70">
            {busy ? "Vérification…" : "Vérifier"}
          </button>
        </div>
        {err && <p id={`${id}-e`} className="mt-3 flex items-center gap-2 text-base font-bold text-(--v2-red)"><Sign kind="stop" className="h-5 w-5" />{err}</p>}
      </form>
      <div aria-live="polite" className="empty:hidden">
        {res && (
          <div className={`mt-5 rounded-lg border-l-8 p-4 ${BOX[res.verdict]}`}>
            <p className="flex items-center gap-3 text-lg font-extrabold">
              <Sign kind={KIND[res.verdict]} />
              <span>{WORD[res.verdict]}&nbsp;: {res.title}</span>
            </p>
            <p className="v2-mono mt-1 break-all text-base text-(--v2-ink-2)">{res.display}</p>
            {res.reasons.length > 0 && (
              <ul className="mt-3 list-disc space-y-1 pl-6 text-base">
                {res.reasons.map((r) => <li key={r.text}>{r.text}</li>)}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
