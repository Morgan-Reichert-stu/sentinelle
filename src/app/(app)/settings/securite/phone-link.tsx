"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Smartphone } from "lucide-react";
import { Button, FormError } from "@/components/ui";
import { phoneLinkDone, startPhoneLink } from "./actions";

/** Téléphone de confiance : QR code à scanner avec le téléphone (connecté au même compte). */
export function PhoneLink({ label }: { label: string }) {
  const router = useRouter();
  const [link, setLink] = useState<{ error?: string; id?: string; url?: string; svg?: string } | null>(null);
  const [status, setStatus] = useState<"pending" | "linked" | "expired" | "unknown">("pending");
  const [creating, startCreate] = useTransition();

  // Attend que le téléphone confirme (vérification toutes les 2 secondes)
  useEffect(() => {
    if (!link?.id) return;
    let alive = true;
    const t = setInterval(async () => {
      const st = await phoneLinkDone(link.id!);
      if (!alive) return;
      setStatus(st);
      if (st !== "pending") clearInterval(t);
      if (st === "linked") router.refresh();
    }, 2000);
    return () => { alive = false; clearInterval(t); };
  }, [link?.id, router]);

  const create = () => startCreate(async () => { setStatus("pending"); setLink(await startPhoneLink()); });

  if (!link?.svg) {
    return (
      <div className="mt-2 space-y-2">
        <Button type="button" variant="secondary" disabled={creating} onClick={create}>
          {creating ? <Loader2 aria-hidden className="h-4 w-4 animate-spin" /> : <Smartphone aria-hidden className="h-4 w-4" />} {label}
        </Button>
        <FormError message={link?.error} />
      </div>
    );
  }
  if (status === "expired") {
    return (
      <div className="mt-2 space-y-2">
        <p className="text-sm text-amber-800">Le QR code a expiré (10 minutes).</p>
        <Button type="button" variant="secondary" onClick={create}>Afficher un nouveau QR code</Button>
      </div>
    );
  }
  return (
    <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-start">
      <div className="h-44 w-44 shrink-0 rounded-lg border border-slate-200 bg-white p-2 [&_svg]:h-full [&_svg]:w-full" dangerouslySetInnerHTML={{ __html: link.svg }} />
      <ol className="space-y-1.5 text-sm text-slate-700">
        <li>1. Scannez ce QR code avec l&apos;appareil photo de votre téléphone.</li>
        <li>2. Connectez-vous avec la même adresse (code reçu par mail).</li>
        <li>3. Touchez « Associer ce téléphone ».</li>
        <li className="flex items-center gap-2 pt-1 text-slate-500" role="status"><Loader2 aria-hidden className="h-3.5 w-3.5 animate-spin" /> En attente de votre téléphone…</li>
      </ol>
    </div>
  );
}
