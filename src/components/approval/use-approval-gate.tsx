"use client";

import { useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { APPROVAL_ACTIONS, type ApprovalAction } from "@/core/auth/approval-actions";
import { useApproval } from "./approval-provider";

/**
 * Branche un formulaire sur la validation au téléphone :
 *  1. à l'envoi, on bloque, on affiche le code et on attend le téléphone ;
 *  2. une fois validé, on renvoie le formulaire avec `approval_id` (vérifié côté serveur).
 *  <form ref={gate.formRef} onSubmit={gate.onSubmit}>{gate.input}…</form>
 */
export function useApprovalGate(action: ApprovalAction | undefined) {
  const ask = useApproval();
  const formRef = useRef<HTMLFormElement>(null);
  const idRef = useRef<HTMLInputElement>(null);
  const approved = useRef(false);
  const [asking, setAsking] = useState(false);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    if (!action || !ask) return;
    if (approved.current) {
      approved.current = false; // une validation = un envoi
      return;
    }
    e.preventDefault();
    const value = String(new FormData(e.currentTarget).get(APPROVAL_ACTIONS[action].field) ?? "");
    setAsking(true);
    ask(action, value)
      .then((id) => {
        if (!id || !idRef.current) return;
        idRef.current.value = id;
        approved.current = true;
        formRef.current?.requestSubmit();
      })
      .catch((err: Error) => toast.error(err.message))
      .finally(() => setAsking(false));
  };

  const input = action ? <input ref={idRef} type="hidden" name="approval_id" defaultValue="" /> : null;
  return { formRef, onSubmit, input, asking };
}
