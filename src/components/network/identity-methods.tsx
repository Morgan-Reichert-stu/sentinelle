"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Landmark, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { proveIdentity } from "@/app/(app)/reseau/actions";

/**
 * PREUVE D'IDENTITÉ DU DIRIGEANT : attestation d'un partenaire agréé (cabinet, banque)
 * qui a déjà vérifié l'identité de la personne. Sentinelle ne garde que le résultat.
 */
export function IdentityMethods({ partnerName }: { partnerName: string | null }) {
  const router = useRouter();
  const [pending, start] = useTransition();

  const run = () =>
    start(async () => {
      const r = await proveIdentity();
      if (r?.error) {
        toast.error(r.error);
        return;
      }
      toast.success(r?.ok ?? "Identité prouvée.");
      router.refresh();
    });

  return (
    <div className="mt-3 space-y-2">
      <p className="text-sm font-medium text-slate-700">Prouvez maintenant l&apos;identité de la personne :</p>
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">
        <span className="w-fit rounded-xl bg-brand-50 p-2 text-brand-600"><Landmark className="h-4 w-4" /></span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-slate-900">Attestation de votre cabinet ou de votre banque</p>
          <p className="mt-1 text-xs leading-snug text-slate-500">
            {partnerName
              ? `${partnerName} a déjà vérifié votre identité : son attestation suffit.`
              : "Votre expert-comptable ou votre banque, s'il a rejoint Sentinelle, peut attester votre identité depuis son espace partenaire."}
          </p>
        </div>
        <button
          type="button"
          disabled={!partnerName || pending}
          onClick={run}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pending && <Loader2 className="h-4 w-4 animate-spin" />} Utiliser l&apos;attestation
        </button>
      </div>
      <p className="flex items-center gap-1.5 text-xs text-slate-500"><ShieldCheck className="h-3.5 w-3.5" /> Sentinelle ne garde ni pièce d&apos;identité ni image : seulement le résultat de la vérification.</p>
    </div>
  );
}
