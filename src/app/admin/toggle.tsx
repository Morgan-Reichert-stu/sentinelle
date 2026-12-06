"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import { cn } from "@/components/ui";

type State = { error?: string; ok?: string } | undefined;

/** Interrupteur en service / à l'arrêt, branché sur une action serveur. */
export function Toggle({ action, code, on, label, locked }: { action: (s: State, f: FormData) => Promise<State>; code: string; on: boolean; label: string; locked?: boolean }) {
  const [state, run, pending] = useActionState(action, undefined);
  useEffect(() => {
    if (state?.ok) toast.success(state.ok);
    if (state?.error) toast.error(state.error);
  }, [state]);
  return (
    <form action={run}>
      <input type="hidden" name="code" value={code} />
      <input type="hidden" name="enable" value={on ? "0" : "1"} />
      <button
        type="submit"
        role="switch"
        aria-checked={on}
        aria-label={`${label} : ${on ? "en service" : "à l'arrêt"}`}
        disabled={pending || locked}
        title={locked ? "Toujours en service" : on ? "Mettre à l'arrêt" : "Remettre en service"}
        className={cn("relative h-5 w-9 shrink-0 rounded-full transition disabled:opacity-60", on ? "bg-emerald-500" : "bg-slate-300", locked && "cursor-not-allowed")}
      >
        <span className={cn("absolute top-0.5 size-4 rounded-full bg-white shadow transition-all", on ? "left-[18px]" : "left-0.5")} />
      </button>
    </form>
  );
}
