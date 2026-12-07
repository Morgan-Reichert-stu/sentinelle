"use client";

import { useEffect, useRef, useState } from "react";

/**
 * CAPTCHA Cloudflare Turnstile (le plus souvent invisible : une simple case, aucune image).
 * Rend un champ caché « cf-turnstile-response » lu par le serveur. Un jeton ne sert qu'une fois :
 * changer `resetKey` en redemande un (après chaque envoi). Sans clé de site (développement), rien n'est affiché.
 */
type Turnstile = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};
declare global {
  interface Window { turnstile?: Turnstile; onTurnstileLoad?: () => void }
}

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";
const SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=onTurnstileLoad";

function loadScript(): Promise<void> {
  if (window.turnstile) return Promise.resolve();
  return new Promise((resolve) => {
    const prev = window.onTurnstileLoad;
    window.onTurnstileLoad = () => { prev?.(); resolve(); };
    if (!document.querySelector(`script[src="${SRC}"]`)) {
      const s = document.createElement("script");
      s.src = SRC;
      s.async = true;
      document.head.appendChild(s);
    }
  });
}

export const captchaOn = !!SITE_KEY;

export function Captcha({ resetKey = 0, onToken }: { resetKey?: number; onToken?: (token: string | null) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);
  const [token, setToken] = useState("");
  const [failed, setFailed] = useState(false);
  const cb = useRef(onToken);
  useEffect(() => { cb.current = onToken; }, [onToken]);

  useEffect(() => {
    if (!SITE_KEY) return;
    let alive = true;
    loadScript().then(() => {
      if (!alive || !box.current || !window.turnstile) return;
      widget.current = window.turnstile.render(box.current, {
        sitekey: SITE_KEY,
        language: "fr",
        appearance: "interaction-only",
        callback: (t: string) => { setToken(t); setFailed(false); cb.current?.(t); },
        "expired-callback": () => { setToken(""); cb.current?.(null); },
        "error-callback": () => { setToken(""); setFailed(true); cb.current?.(null); },
      });
    });
    return () => {
      alive = false;
      if (widget.current && window.turnstile) window.turnstile.remove(widget.current);
      widget.current = null;
    };
  }, []);

  // Nouveau jeton après chaque envoi
  useEffect(() => {
    if (resetKey && widget.current && window.turnstile) {
      window.turnstile.reset(widget.current);
      setToken("");
      cb.current?.(null);
    }
  }, [resetKey]);

  if (!SITE_KEY) return null;
  return (
    <div>
      <div ref={box} />
      <input type="hidden" name="cf-turnstile-response" value={token} />
      {failed && <p className="mt-1 text-xs text-red-700">La vérification anti-robot n&apos;a pas pu se charger. Désactivez un éventuel bloqueur pour ce site, puis rechargez la page.</p>}
    </div>
  );
}
