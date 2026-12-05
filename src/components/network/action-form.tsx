"use client";

import { useActionState, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { CheckCircle2, Copy, ExternalLink } from "lucide-react";
import { cn } from "@/components/ui";

type State = { error?: string; ok?: string; link?: string } | undefined;

/**
 * Formulaire branché sur une Server Action qui renvoie { ok | error | link }.
 * Affiche le résultat sous le formulaire (succès en vert, erreur en rouge).
 */
export function ActionForm({
  action,
  children,
  submit,
  className,
  submitClassName,
  hidden,
}: {
  action: (state: State, form: FormData) => Promise<State>;
  children?: ReactNode;
  submit: string;
  className?: string;
  submitClassName?: string;
  hidden?: Record<string, string>;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  // Les messages de succès s'effacent seuls (sauf s'ils contiennent un lien à copier).
  const [dismissed, setDismissed] = useState<State>(undefined);
  const visible = state === dismissed ? undefined : state;
  useEffect(() => {
    if (state?.ok && !state.link) {
      const t = setTimeout(() => setDismissed(state), 4000);
      return () => clearTimeout(t);
    }
  }, [state]);
  return (
    <form action={formAction} className={cn("space-y-3", className)}>
      {hidden && Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      {children}
      <button
        disabled={pending}
        className={cn(
          "inline-flex items-center gap-2 rounded-full bg-brand-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-700 disabled:opacity-50",
          submitClassName,
        )}
      >
        {pending ? "Un instant…" : submit}
      </button>
      {visible?.error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{visible.error}</p>}
      {visible?.ok && (
        <div className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          <p className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />{visible.ok}</p>
          {visible.link && <InviteLink path={visible.link} />}
        </div>
      )}
    </form>
  );
}

/** Lien d'invitation (démo : à ouvrir en navigation privée pour jouer le partenaire). */
function InviteLink({ path }: { path: string }) {
  const url = typeof window !== "undefined" ? `${window.location.origin}${path}` : path;
  return (
    <div className="mt-2 rounded-lg bg-white p-2 text-xs text-slate-600 ring-1 ring-emerald-200">
      <p className="mb-1 font-medium">Mode démo : le mail n&apos;est pas envoyé. Lien d&apos;invitation :</p>
      <div className="flex items-center gap-2">
        <code className="flex-1 truncate rounded bg-slate-50 px-2 py-1">{url}</code>
        <button type="button" onClick={() => navigator.clipboard?.writeText(url)} className="rounded p-1 hover:bg-slate-100" title="Copier">
          <Copy className="h-3.5 w-3.5" />
        </button>
        <Link href={path} target="_blank" className="rounded p-1 hover:bg-slate-100" title="Ouvrir">
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>
      <p className="mt-1 text-[11px] text-slate-400">Astuce : ouvrez-le dans une fenêtre de navigation privée pour jouer le partenaire invité.</p>
    </div>
  );
}
