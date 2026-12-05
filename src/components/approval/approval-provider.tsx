"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CheckCircle2, Loader2, ShieldX, Smartphone, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { APPROVAL_TTL_SECONDS, type ApprovalAction } from "@/core/auth/approval-actions";
import { getApprovalStatus, requestApproval } from "@/app/(app)/valider/actions";
import { PhonePrompt } from "./phone-prompt";
import { deviceId } from "./device";

/**
 * VALIDATION SUR LE TÉLÉPHONE — côté navigateur.
 *  - `useApproval()(action, valeur)` : affiche le code à 2 chiffres et attend le téléphone ;
 *    renvoie l'identifiant de la validation (à joindre au formulaire) ou null.
 *  - Sur les AUTRES appareils de la personne, <PhonePrompt> affiche la demande.
 * Canal temps réel par personne : il ne transporte que l'identifiant de la demande,
 * jamais le code (production : canal privé avec autorisation).
 */
type Ask = (action: ApprovalAction, value: string) => Promise<string | null>;
const Ctx = createContext<{ ask: Ask; signal: number; notify: () => void } | null>(null);

const useCtx = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error("useApproval doit être utilisé dans <ApprovalProvider>");
  return c;
};
/** null hors de l'espace connecté (pages publiques). */
export const useApproval = () => useContext(Ctx)?.ask ?? null;
/** Pour l'écran /valider : messages temps réel reçus + envoi d'un signal. */
export const useApprovalBus = () => {
  const { signal, notify } = useCtx();
  return { signal, notify };
};

function agentLabel() {
  const ua = navigator.userAgent;
  const browser = /Edg\//.test(ua) ? "Edge" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "Navigateur";
  const os = /iPhone|iPad/.test(ua) ? "iPhone" : /Android/.test(ua) ? "Android" : /Mac OS/.test(ua) ? "Mac" : /Windows/.test(ua) ? "Windows" : /Linux/.test(ua) ? "Linux" : "ordinateur";
  return `${browser} sur ${os}`;
}

export const approvalChannel = (userId: string) => `approvals:user:${userId}`;

type Waiting = { id: string; code: string; expiresAt: number; status: "pending" | "approved" | "denied" | "expired" };

export function ApprovalProvider({ userId, children }: { userId: string; children: ReactNode }) {
  const pathname = usePathname();
  const [waiting, setWaiting] = useState<Waiting | null>(null);
  const resolver = useRef<((id: string | null) => void) | null>(null);
  const channel = useRef<ReturnType<ReturnType<typeof createClient>["channel"]> | null>(null);
  const [signal, setSignal] = useState(0); // incrémenté à chaque message reçu

  // Canal temps réel : « nouvelle demande » (vers le téléphone) et « décision » (vers l'ordinateur)
  useEffect(() => {
    const supabase = createClient();
    const ch = supabase.channel(approvalChannel(userId));
    ch.on("broadcast", { event: "changed" }, () => setSignal((n) => n + 1));
    ch.subscribe();
    channel.current = ch;
    return () => {
      channel.current = null;
      supabase.removeChannel(ch);
    };
  }, [userId]);

  const notify = useCallback(() => {
    channel.current?.send({ type: "broadcast", event: "changed", payload: {} });
  }, []);

  const finish = useCallback((result: string | null) => {
    resolver.current?.(result);
    resolver.current = null;
  }, []);

  const ask: Ask = useCallback(
    async (action, value) => {
      const r = await requestApproval(action, value, deviceId(), agentLabel());
      if ("error" in r) {
        setWaiting(null);
        throw new Error(r.error);
      }
      setWaiting({ id: r.id, code: r.code, expiresAt: new Date(r.expiresAt).getTime(), status: "pending" });
      notify();
      return new Promise<string | null>((resolve) => {
        resolver.current = resolve;
      });
    },
    [notify],
  );

  // Ordinateur : on suit la demande (message temps réel + vérification toutes les 2 s)
  useEffect(() => {
    if (!waiting || waiting.status !== "pending") return;
    let stop = false;
    const check = async () => {
      const s = await getApprovalStatus(waiting.id);
      if (stop || s === "pending") return;
      const status = s === "approved" || s === "consumed" ? "approved" : s === "denied" ? "denied" : "expired";
      setWaiting((w) => (w && w.id === waiting.id ? { ...w, status } : w));
      if (status === "approved") setTimeout(() => { setWaiting(null); finish(waiting.id); }, 700);
    };
    check();
    const t = setInterval(check, 2000);
    return () => { stop = true; clearInterval(t); };
  }, [waiting, signal, finish]);

  const cancel = () => {
    setWaiting(null);
    finish(null);
  };

  return (
    <Ctx.Provider value={{ ask, signal, notify }}>
      {children}
      {waiting && <CodeDialog w={waiting} onClose={cancel} />}
      {pathname !== "/valider" && <PhonePrompt signal={signal} onAnswered={notify} />}
    </Ctx.Provider>
  );
}

function CodeDialog({ w, onClose }: { w: Waiting; onClose: () => void }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, []);
  const left = Math.max(0, Math.round((w.expiresAt - now) / 1000));
  const status = w.status === "pending" && left === 0 ? "expired" : w.status;

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/40 p-3 backdrop-blur-sm sm:items-center" role="dialog" aria-modal aria-labelledby="approval-title">
      <div className="pop w-full max-w-sm overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-3 px-6 pt-6">
          <div>
            <p id="approval-title" className="text-lg font-semibold tracking-tight">Validez sur votre téléphone</p>
            <p className="mt-1 text-sm text-slate-500">Ouvrez Sentinelle sur votre téléphone et saisissez ce code.</p>
          </div>
          <button onClick={onClose} className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100" aria-label="Annuler">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-6 py-6 text-center">
          {status === "pending" && (
            <>
              <div className="relative mx-auto flex h-28 w-28 items-center justify-center">
                <svg className="absolute inset-0 -rotate-90" viewBox="0 0 100 100" aria-hidden>
                  <circle cx="50" cy="50" r="46" fill="none" stroke="#e2e8f0" strokeWidth="5" />
                  <circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" className="text-brand-600 transition-[stroke-dashoffset] duration-500" strokeDasharray={289} strokeDashoffset={289 * (1 - left / APPROVAL_TTL_SECONDS)} />
                </svg>
                <span className="font-mono text-5xl font-bold tabular-nums tracking-wider text-slate-900" aria-label={`Code ${w.code.split("").join(" ")}`}>{w.code}</span>
              </div>
              <p className="mt-4 flex items-center justify-center gap-2 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin" /> En attente de votre téléphone · {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
              </p>
            </>
          )}
          {status === "approved" && (
            <div className="pop py-4">
              <CheckCircle2 className="mx-auto h-16 w-16 text-emerald-600" />
              <p className="mt-3 font-semibold text-emerald-800">Validé depuis votre téléphone</p>
            </div>
          )}
          {status === "denied" && (
            <div className="pop py-4">
              <ShieldX className="mx-auto h-16 w-16 text-red-600" />
              <p className="mt-3 font-semibold text-red-800">Refusé depuis votre téléphone</p>
              <p className="mt-1 text-sm text-slate-500">L&apos;action n&apos;a pas été faite. Si ce n&apos;était pas vous, prévenez votre administrateur.</p>
            </div>
          )}
          {status === "expired" && (
            <div className="pop py-4">
              <ShieldX className="mx-auto h-16 w-16 text-slate-400" />
              <p className="mt-3 font-semibold text-slate-700">Demande expirée</p>
              <p className="mt-1 text-sm text-slate-500">Recommencez l&apos;action pour obtenir un nouveau code.</p>
            </div>
          )}
        </div>

        <div className="border-t border-slate-100 bg-slate-50 px-6 py-3 text-xs text-slate-500">
          {status === "pending" ? (
            <p className="flex items-start gap-2">
              <Smartphone className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                Pas de téléphone sous la main pour la démo ?{" "}
                <Link href="/valider" target="_blank" className="font-medium text-brand-700 underline">Ouvrir l&apos;écran de validation</Link> dans un autre onglet.
              </span>
            </p>
          ) : (
            <button onClick={onClose} className="w-full rounded-full bg-white py-2 font-medium text-slate-700 ring-1 ring-slate-200">Fermer</button>
          )}
        </div>
      </div>
    </div>
  );
}
