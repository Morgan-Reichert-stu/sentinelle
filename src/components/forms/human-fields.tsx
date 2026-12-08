"use client";

import { useEffect, useRef, useState } from "react";
import { getFormTicket } from "@/core/security/humanity-actions";

/**
 * Champs invisibles de la détection des robots (aucune action demandée à l'humain) :
 * ticket signé à l'affichage, compteur d'activité réelle (clavier, souris, toucher), champ piège hors écran.
 * Le champ piège est retiré de la tabulation et des lecteurs d'écran : seul un robot le remplit.
 */
export function HumanFields({ formId }: { formId: "login-code" | "login-password" | "partner-code" | "client-code" | "waitlist" | "contact" | "community-report" }) {
  const [ticket, setTicket] = useState("");
  const activity = useRef<HTMLInputElement>(null);
  useEffect(() => {
    let alive = true;
    getFormTicket(formId).then((t) => { if (alive) setTicket(t); }).catch(() => {});
    let n = 0;
    const bump = () => { n += 1; if (activity.current) activity.current.value = String(n); };
    const evs = ["keydown", "pointerdown", "pointermove", "touchstart"] as const;
    evs.forEach((e) => window.addEventListener(e, bump, { passive: true }));
    return () => { alive = false; evs.forEach((e) => window.removeEventListener(e, bump)); };
  }, [formId]);
  return (
    <>
      <input type="hidden" name="hc_ticket" value={ticket} readOnly />
      <input type="hidden" name="hc_activity" defaultValue="0" ref={activity} />
      <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", width: 1, height: 1, overflow: "hidden" }}>
        <label>
          Site web (laisser vide)
          <input type="text" name="website_url" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>
    </>
  );
}
