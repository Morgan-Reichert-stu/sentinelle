"use client";

import { useActionState, useEffect, type ReactNode } from "react";
import { toast } from "sonner";
import Link from "next/link";
import { CheckCircle2, Copy, ExternalLink } from "lucide-react";
import { cn, DemoTag } from "@/components/ui";
import type { ApprovalAction } from "@/core/auth/approval-actions";
import { useApprovalGate } from "@/components/approval/use-approval-gate";
import type { ActionResult } from "@/lib/action-state";

type State = ActionResult<{ link?: string }>;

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
  approval,
}: {
  action: (state: State, form: FormData) => Promise<State>;
  children?: ReactNode;
  submit: string;
  className?: string;
  submitClassName?: string;
  hidden?: Record<string, string>;
  /** Action sensible : à valider sur le téléphone avant l'envoi. */
  approval?: ApprovalAction;
}) {
  const { formRef: gateRef, onSubmit: gateSubmit, input: gateInput, asking } = useApprovalGate(approval);
  const [state, formAction, pending] = useActionState(action, undefined);
  // Retour d'action : notification (toast) ; le lien d'invitation reste affiché sous le formulaire.
  useEffect(() => {
    if (state?.ok) toast.success(state.ok);
    if (state?.error) toast.error(state.error);
  }, [state]);
  const visible = state;
  return (
    <form ref={gateRef} action={formAction} onSubmit={gateSubmit} className={cn("space-y-3", className)}>
      {gateInput}
      {hidden && Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      {children}
      <button
        disabled={pending || asking}
        className={cn(
          "inline-flex items-center gap-2 rounded-full bg-brand-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-700 disabled:opacity-50",
          submitClassName,
        )}
      >
        {pending ? "Un instant…" : asking ? "Validation sur le téléphone…" : submit}
      </button>
      {visible?.error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{visible.error}</p>}
      {visible?.link && (
        <div className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          <p className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />{visible.ok}</p>
          <InviteLink path={visible.link} />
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
      <p className="mb-1 flex items-center gap-1.5 font-medium"><DemoTag /> Mail non envoyé. Lien d&apos;invitation :</p>
      <div className="flex items-center gap-2">
        <code className="flex-1 truncate rounded bg-slate-50 px-2 py-1">{url}</code>
        <button type="button" onClick={() => navigator.clipboard?.writeText(url)} className="rounded p-1 hover:bg-slate-100" title="Copier">
          <Copy className="h-3.5 w-3.5" />
        </button>
        <Link href={path} target="_blank" className="rounded p-1 hover:bg-slate-100" title="Ouvrir">
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>
      <p className="mt-1 text-xs text-slate-400">Astuce : ouvrez-le dans une fenêtre de navigation privée pour jouer le partenaire invité.</p>
    </div>
  );
}
