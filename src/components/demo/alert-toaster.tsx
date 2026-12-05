"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ShieldAlert, X } from "lucide-react";

type LatestAlert = {
  id: string;
  title: string;
  level: string;
  entity_type: string;
  entity_id: string | null;
  investigations: { summary: string | null; recommendation: string | null } | null;
};

/**
 * Notification façon messagerie d'équipe (Teams / Slack) : apparaît quand
 * Sentinelle lève une NOUVELLE alerte pendant la démo.
 */
export function AlertToaster() {
  const [alert, setAlert] = useState<LatestAlert | null>(null);
  const lastSeen = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    let stop = false;
    const poll = async () => {
      try {
        const res = await fetch("/api/alerts/latest", { cache: "no-store" });
        if (res.ok) {
          const { alert: latest } = (await res.json()) as { alert: LatestAlert | null };
          if (lastSeen.current === undefined) lastSeen.current = latest?.id ?? null; // état initial : pas de notif
          else if (latest && latest.id !== lastSeen.current) {
            lastSeen.current = latest.id;
            setAlert(latest);
          }
        }
      } catch {
        /* réseau indisponible : on réessaie */
      }
      if (!stop) setTimeout(poll, 2000);
    };
    poll();
    return () => {
      stop = true;
    };
  }, []);

  useEffect(() => {
    if (!alert) return;
    const t = setTimeout(() => setAlert(null), 15000);
    return () => clearTimeout(t);
  }, [alert]);

  if (!alert) return null;
  const href = alert.entity_type === "payment" ? `/demo/banque?tab=payments&id=${alert.entity_id}` : `/demo/mail?id=${alert.entity_id}`;

  return (
    <div className="fixed bottom-6 left-6 z-50 w-96 animate-[fadein_.3s_ease-out] overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200">
      <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50 px-4 py-2 text-xs text-slate-500">
        <span className="flex h-5 w-5 items-center justify-center rounded-md bg-brand-600 text-white"><ShieldAlert className="h-3 w-3" /></span>
        <span className="font-semibold text-slate-700">Sentinelle</span> · messagerie d&apos;équipe · maintenant
        <button onClick={() => setAlert(null)} className="ml-auto rounded p-0.5 hover:bg-slate-200"><X className="h-3.5 w-3.5" /></button>
      </div>
      <div className="p-4">
        <p className="text-sm font-semibold text-red-700">🚨 {alert.title}</p>
        <p className="mt-1 line-clamp-3 text-[13px] text-slate-600">{alert.investigations?.summary}</p>
        <div className="mt-3 flex gap-2">
          <Link href={href} onClick={() => setAlert(null)} className="rounded-full bg-brand-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-700">
            Voir l&apos;analyse
          </Link>
          <button onClick={() => setAlert(null)} className="rounded-full px-3 py-1.5 text-xs font-medium text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50">
            Plus tard
          </button>
        </div>
      </div>
    </div>
  );
}
