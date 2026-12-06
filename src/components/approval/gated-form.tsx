"use client";

import type { ReactNode } from "react";
import type { ApprovalAction } from "@/core/auth/approval-actions";
import { useApprovalGate } from "./use-approval-gate";

/**
 * Formulaire simple (action serveur sans retour) branché sur la validation au téléphone.
 * Sans `approval`, c'est un formulaire ordinaire.
 */
export function GatedForm({ action, approval, children, className }: { action: (form: FormData) => Promise<void>; approval?: ApprovalAction; children: ReactNode; className?: string }) {
  const { formRef, onSubmit, input } = useApprovalGate(approval);
  return (
    <form ref={formRef} action={action} onSubmit={onSubmit} className={className}>
      {input}
      {children}
    </form>
  );
}
