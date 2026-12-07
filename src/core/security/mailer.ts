import "server-only";
import { env } from "@/lib/env";

/**
 * MAILS DE SÉCURITÉ envoyés par l'application (nouvelle connexion, appareil associé…).
 * Production : Brevo (prestataire français), par son API (BREVO_API_KEY) ou par SMTP (SMTP_HOST/USER/PASS),
 * expéditeur vérifié dans Brevo (MAIL_FROM), idéalement sur NOTRE domaine (SPF, DKIM, DMARC configurés).
 * Développement local : boîte de test Mailpit (http://localhost:54324). Sinon : rien n'est envoyé (journalisé).
 * Les mails de connexion eux-mêmes (codes) partent de Supabase Auth, branché sur le même SMTP.
 */
export type Mail = { to: string; subject: string; text: string; html?: string };

/** Envoi avec une nouvelle tentative : un refus passager du prestataire (réseau, file d'attente) ne fait plus perdre le mail. */
export async function sendMail(mail: Mail): Promise<boolean> {
  if (await sendOnce(mail)) return true;
  await new Promise((r) => setTimeout(r, 1500));
  const ok = await sendOnce(mail);
  if (!ok) console.error("[mail] échec après 2 tentatives :", mail.subject);
  return ok;
}

async function sendOnce(mail: Mail): Promise<boolean> {
  const from = { email: env.MAIL_FROM, name: "Sentinelle" };
  try {
    if (env.BREVO_API_KEY) {
      const res = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: { "api-key": env.BREVO_API_KEY, "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({ sender: from, to: [{ email: mail.to }], subject: mail.subject, textContent: mail.text, htmlContent: mail.html ?? textToHtml(mail.text) }),
        signal: AbortSignal.timeout(8000),
      });
      return res.ok;
    }
    if (env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS) {
      const { createTransport } = await import("nodemailer");
      const transport = createTransport({ host: env.SMTP_HOST, port: env.SMTP_PORT, secure: env.SMTP_PORT === 465, auth: { user: env.SMTP_USER, pass: env.SMTP_PASS }, connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 10000 });
      const info = await transport.sendMail({ from: { name: from.name, address: from.email }, to: mail.to, subject: mail.subject, text: mail.text, html: mail.html ?? textToHtml(mail.text) });
      return info.accepted.length > 0;
    }
    if (/127\.0\.0\.1|localhost/.test(env.NEXT_PUBLIC_SUPABASE_URL)) {
      const res = await fetch("http://127.0.0.1:54324/api/v1/send", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ From: { Email: from.email, Name: from.name }, To: [{ Email: mail.to }], Subject: mail.subject, Text: mail.text, HTML: mail.html ?? textToHtml(mail.text) }),
        signal: AbortSignal.timeout(3000),
      });
      return res.ok;
    }
  } catch (e) {
    console.error("[mail] envoi impossible", (e as Error).message);
    return false;
  }
  console.warn("[mail] aucun prestataire configuré : mail non envoyé —", mail.subject);
  return false;
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
function textToHtml(text: string) {
  return `<div style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.5;color:#0f172a;max-width:560px">${text.split("\n\n").map((p) => `<p>${esc(p).replace(/\n/g, "<br>")}</p>`).join("")}</div>`;
}
