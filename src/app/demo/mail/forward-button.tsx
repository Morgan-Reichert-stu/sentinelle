"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Forward, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { forwardToSentinelle } from "./actions";

const ADDRESS = "verifier@sentinelle.test";
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * « Transférer à Sentinelle » : le mail part vers l'adresse de vérification,
 * puis la réponse (verdict + action à faire) arrive dans la boîte. Aucune installation.
 */
export function ForwardToSentinelle({ emailId }: { emailId: string }) {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "sending" | "waiting">("idle");

  async function run() {
    setState("sending");
    await wait(600);
    toast.success(`Transféré à ${ADDRESS} : réponse dans un instant`);
    setState("waiting");
    await wait(1500);
    const res = await forwardToSentinelle(emailId).catch(() => ({ ok: false as const, error: "Envoi impossible. Réessayez dans un instant." }));
    setState("idle");
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast("Nouvelle réponse de Sentinelle", {
      description: res.verdict === "ok" ? "Ce message semble légitime." : res.verdict === "caution" ? "Prudence : vérifiez avant d'agir." : "Ne donnez pas suite.",
      action: { label: "Ouvrir", onClick: () => router.push(`/demo/mail?id=${res.replyId}`) },
    });
    router.refresh();
  }

  const busy = state !== "idle";
  return (
    <button
      type="button"
      onClick={run}
      disabled={busy}
      title={`Transférer ce message à ${ADDRESS} pour vérification`}
      className="inline-flex items-center gap-2 rounded-full px-5 py-2 text-sm font-medium text-brand-700 ring-1 ring-brand-300 transition hover:bg-brand-50 disabled:cursor-wait disabled:opacity-70"
    >
      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Forward className="h-4 w-4" />}
      {state === "sending" ? "Envoi à Sentinelle…" : state === "waiting" ? "Sentinelle vérifie…" : "Transférer à Sentinelle"}
    </button>
  );
}
