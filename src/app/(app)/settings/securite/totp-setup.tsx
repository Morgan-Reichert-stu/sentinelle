"use client";

import { useActionState, useState, useTransition } from "react";
import { Loader2, ShieldCheck } from "lucide-react";
import { Button, FormError, Input } from "@/components/ui";
import { confirmTotp, startTotp, type MfaState } from "./actions";

/** Activation en 2 temps : scanner le QR code, puis saisir le premier code affiché. */
export function TotpSetup() {
  const [start, setStart] = useState<MfaState>();
  const [starting, startTransition] = useTransition();
  const [confirm, action, confirming] = useActionState(confirmTotp, undefined);
  const enrol = confirm?.factorId ? confirm : start;

  if (confirm?.ok) return <p className="mt-3 text-sm font-medium text-emerald-700">{confirm.ok}</p>;
  if (!enrol?.factorId) {
    return (
      <div className="mt-3">
        <Button type="button" disabled={starting} onClick={() => startTransition(async () => setStart(await startTotp()))}>
          {starting ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />} Activer la double authentification
        </Button>
        <FormError message={start?.error} />
        <p className="mt-2 text-xs text-slate-500">Il vous faut une application d&apos;authentification sur votre téléphone (celle que vous utilisez déjà, ou celle de votre gestionnaire de mots de passe).</p>
      </div>
    );
  }
  return (
    <form action={action} className="mt-4 space-y-3">
      <input type="hidden" name="factorId" value={enrol.factorId} />
      <input type="hidden" name="qr" value={enrol.qr} />
      <input type="hidden" name="secret" value={enrol.secret} />
      <ol className="space-y-3 text-sm text-slate-700">
        <li>
          <span className="font-medium">1. Scannez ce QR code</span> avec votre application d&apos;authentification.
          {/* eslint-disable-next-line @next/next/no-img-element -- QR code SVG fourni par Supabase (data URL) */}
          <img src={enrol.qr} alt="QR code à scanner" width={176} height={176} className="mt-2 rounded-lg border border-slate-200 bg-white p-2" />
          <details className="mt-1 text-xs text-slate-500">
            <summary className="cursor-pointer">Impossible de scanner ? Saisissez la clé à la main</summary>
            <code className="mt-1 block break-all rounded bg-slate-50 px-2 py-1 font-mono text-slate-800">{enrol.secret}</code>
          </details>
        </li>
        <li>
          <label htmlFor="totp-code" className="font-medium">2. Saisissez le code à 6 chiffres affiché</label>
          <div className="mt-1 flex gap-2">
            <Input id="totp-code" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="123456" className="max-w-40 text-center font-mono tracking-widest" autoFocus />
            <Button type="submit" disabled={confirming}>{confirming ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Confirmer</Button>
          </div>
        </li>
      </ol>
      <FormError message={confirm?.error} />
    </form>
  );
}
