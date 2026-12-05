"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle2, Laptop, ShieldAlert, ShieldCheck, ShieldX } from "lucide-react";
import { listPendingApprovals, respondToApproval } from "@/app/(app)/valider/actions";
import { cn } from "@/components/ui";
import { deviceId } from "./device";

type Pending = Awaited<ReturnType<typeof listPendingApprovals>>[number];

/**
 * Demande de validation reçue sur le téléphone : la personne doit saisir le code
 * affiché sur son ordinateur. « Ce n'est pas moi » refuse et trace la tentative.
 * - mode « overlay » (partout dans l'app) : seulement les demandes venues d'un AUTRE appareil ;
 * - mode « page » (/valider) : toutes les demandes, utile pour une démo sur un seul écran.
 */
export function PhonePrompt({ signal, onAnswered, mode = "overlay" }: { signal: number; onAnswered: () => void; mode?: "overlay" | "page" }) {
  const [item, setItem] = useState<Pending | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<"approved" | "denied" | null>(null);
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const refresh = useCallback(async () => {
    const list = await listPendingApprovals().catch(() => []);
    const mine = deviceId();
    const next = list.find((a) => mode === "page" || a.requester_device !== mine) ?? null;
    setLoaded(true);
    setItem((cur) => {
      if (cur?.id !== next?.id) {
        setCode("");
        setError(null);
      }
      return next;
    });
  }, [mode]);

  // Nouvelle demande : message temps réel, retour sur l'appli, et vérification de secours
  useEffect(() => {
    if (done) return;
    const first = setTimeout(refresh, 0);
    const onVisible = () => document.visibilityState === "visible" && refresh();
    document.addEventListener("visibilitychange", onVisible);
    const t = setInterval(() => document.visibilityState === "visible" && refresh(), mode === "page" ? 3000 : 8000);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      clearInterval(t);
      clearTimeout(first);
    };
  }, [signal, refresh, mode, done]);

  useEffect(() => {
    if (item) setTimeout(() => inputRef.current?.focus(), 250);
  }, [item]);

  const answer = async (value: string | null) => {
    if (!item) return;
    setBusy(true);
    const r = await respondToApproval(item.id, value);
    setBusy(false);
    onAnswered();
    if ("status" in r && (r.status === "approved" || r.status === "denied")) {
      setDone(r.status);
      if (r.status === "approved" && navigator.vibrate) navigator.vibrate(30);
      setTimeout(() => {
        setDone(null);
        setItem(null);
        refresh();
      }, 2200);
      return;
    }
    setCode("");
    setError(r.error ?? null);
    inputRef.current?.focus();
  };

  if (mode === "page" && loaded && !item && !done) {
    return (
      <div className="enter rounded-3xl bg-white p-8 text-center ring-1 ring-slate-200">
        <ShieldCheck className="mx-auto h-10 w-10 text-slate-300" />
        <p className="mt-3 font-medium text-slate-700">Aucune demande en attente</p>
        <p className="mt-1 text-sm text-slate-500">Lancez une action sensible sur votre ordinateur (publier un RIB, créer une clé d&apos;API…) : elle apparaîtra ici.</p>
      </div>
    );
  }
  if (!item && !done) return null;

  const body = (
    <div className={cn("w-full max-w-sm overflow-hidden rounded-3xl bg-white", mode === "overlay" ? "pop shadow-2xl" : "enter ring-1 ring-slate-200")}>
      {done ? (
        <div className="pop px-6 py-10 text-center">
          {done === "approved" ? <CheckCircle2 className="mx-auto h-16 w-16 text-emerald-600" /> : <ShieldX className="mx-auto h-16 w-16 text-red-600" />}
          <p className="mt-3 text-lg font-semibold">{done === "approved" ? "Action validée" : "Demande refusée"}</p>
          <p className="mt-1 text-sm text-slate-500">{done === "approved" ? "Vous pouvez reprendre sur votre ordinateur." : "Rien n'a été fait. La tentative est notée dans le journal."}</p>
        </div>
      ) : item && (
        <>
          <div className="bg-brand-600 px-6 pb-5 pt-6 text-white">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-brand-100">
              <ShieldAlert className="h-4 w-4" /> Demande de validation
            </p>
            <p className="mt-2 text-xl font-semibold leading-snug">{item.title}</p>
            {item.detail && <p className="mt-1 break-all font-mono text-sm text-brand-50">{item.detail}</p>}
            {item.hint && <p className="mt-2 text-sm text-brand-100">{item.hint}</p>}
            <p className="mt-3 flex items-center gap-1.5 text-xs text-brand-100">
              <Laptop className="h-3.5 w-3.5" /> Depuis {item.requester_agent ?? "un ordinateur"} · {new Date(item.created_at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
            </p>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (code.length === 2) answer(code);
            }}
            className="space-y-3 px-6 py-5"
          >
            <label htmlFor="approval-code" className="block text-center text-sm font-medium text-slate-700">Saisissez le code affiché sur votre ordinateur</label>
            <input
              ref={inputRef}
              id="approval-code"
              value={code}
              onChange={(e) => {
                const v = e.target.value.replace(/\D/g, "").slice(0, 2);
                setCode(v);
                setError(null);
              }}
              inputMode="numeric"
              autoComplete="off"
              pattern="\d{2}"
              maxLength={2}
              placeholder="••"
              aria-describedby={error ? "approval-error" : undefined}
              className="mx-auto block h-16 w-32 rounded-2xl bg-slate-50 text-center font-mono text-4xl font-bold tracking-[0.3em] ring-1 ring-slate-200 outline-none focus:ring-2 focus:ring-brand-500"
            />
            {error && <p id="approval-error" role="alert" className="enter rounded-xl bg-red-50 px-3 py-2 text-center text-sm text-red-700">{error}</p>}
            <button disabled={busy || code.length !== 2} className={cn("h-12 w-full rounded-2xl bg-brand-600 font-semibold text-white transition disabled:opacity-40 active:scale-[0.98]", busy && "shine")}>
              Valider
            </button>
            <button type="button" disabled={busy} onClick={() => answer(null)} className="h-11 w-full rounded-2xl text-sm font-medium text-red-700 hover:bg-red-50">
              Ce n&apos;est pas moi : refuser
            </button>
            <p className="text-center text-xs text-slate-400">Vous ne voyez pas de code à l&apos;écran ? Refusez : quelqu&apos;un d&apos;autre utilise votre compte.</p>
          </form>
        </>
      )}
    </div>
  );

  if (mode === "page") return body;
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-950/50 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-sm sm:items-center" role="dialog" aria-modal aria-label="Demande de validation">
      {body}
    </div>
  );
}
