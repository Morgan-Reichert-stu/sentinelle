import "server-only";
import { env } from "@/lib/env";
import { clientIp } from "./client-ip";

/**
 * CAPTCHA Cloudflare Turnstile (sans image à déchiffrer, respectueux de la vie privée).
 * Actif dès que TURNSTILE_SECRET_KEY est défini ; sinon (développement local) on ne bloque pas.
 */
export const captchaEnabled = () => !!env.TURNSTILE_SECRET_KEY;

export async function verifyCaptcha(token: FormDataEntryValue | null): Promise<boolean> {
  if (!captchaEnabled()) return true;
  if (typeof token !== "string" || !token) return false;
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: token, remoteip: await clientIp() }),
      signal: AbortSignal.timeout(5000),
    });
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    return false;
  }
}

export const CAPTCHA_ERROR = "Vérification anti-robot échouée ou expirée. Cochez à nouveau la case, puis réessayez.";
