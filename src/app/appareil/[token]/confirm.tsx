"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { Button, FormError } from "@/components/ui";
import { linkThisPhone } from "./actions";

export function LinkPhoneButton({ token }: { token: string }) {
  const [r, setR] = useState<{ ok?: string; error?: string } | null>(null);
  const [pending, start] = useTransition();
  if (r?.ok) return <p className="flex items-center gap-2 rounded-lg bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"><CheckCircle2 className="h-5 w-5" /> {r.ok}</p>;
  return (
    <div className="space-y-3">
      <Button type="button" className="h-12 w-full" disabled={pending} onClick={() => start(async () => setR(await linkThisPhone(token)))}>
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Associer ce téléphone
      </Button>
      <FormError message={r?.error} />
    </div>
  );
}
