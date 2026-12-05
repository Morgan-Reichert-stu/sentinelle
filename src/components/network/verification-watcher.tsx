"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Rafraîchit la page dès que le partenaire a répondu. */
export function VerificationWatcher({ alertId }: { alertId: string }) {
  const router = useRouter();
  useEffect(() => {
    let stop = false;
    const tick = async () => {
      try {
        const res = await fetch(`/api/verifications?alertId=${alertId}`, { cache: "no-store" });
        if (res.ok) {
          const { request } = (await res.json()) as { request: { status: string } | null };
          if (request && request.status !== "pending") {
            router.refresh();
            return;
          }
        }
      } catch {
        /* on réessaie */
      }
      if (!stop) setTimeout(tick, 2000);
    };
    tick();
    return () => {
      stop = true;
    };
  }, [alertId, router]);
  return null;
}
