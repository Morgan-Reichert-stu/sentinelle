"use client";

import { useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ATTACHMENT_ACCEPT, ATTACHMENT_MAX, ATTACHMENT_TYPES, CUSTOMER_KINDS } from "@/core/support/ticket-labels";

/**
 * Nouvelle demande d'assistance. Envoi en multipart vers /support/nouveau (pièce jointe jusqu'à 5 Mo).
 * Les erreurs sont affichées sous le formulaire et annoncées aux lecteurs d'écran.
 */
export function NewTicketForm() {
  const router = useRouter();
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const [kind, setKind] = useState("question");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const data = new FormData(e.currentTarget);
    const file = data.get("file");
    if (file instanceof File && file.size > 0) {
      if (file.size > ATTACHMENT_MAX) return setError("La pièce jointe dépasse 5 Mo.");
      if (!ATTACHMENT_TYPES[file.type]) return setError("Type de fichier refusé : PNG, JPEG, WebP, PDF ou texte seulement.");
    }
    setPending(true);
    try {
      const res = await fetch("/support/nouveau", { method: "POST", body: data });
      const out = (await res.json().catch(() => ({ error: "Session expirée : reconnectez-vous puis réessayez." }))) as { ok?: string; error?: string; id?: string };
      if (out.ok && out.id) {
        toast.success(out.ok);
        form.current?.reset();
        router.push(`/support/${out.id}`);
        router.refresh();
      } else setError(out.error ?? "La demande n'a pas pu être envoyée.");
    } catch {
      setError("Connexion impossible. Vérifiez votre réseau et réessayez.");
    } finally {
      setPending(false);
    }
  }

  const fieldCls = "w-full rounded-md border border-slate-300 bg-white px-3 text-sm focus-visible:border-brand-600 focus-visible:outline-3 focus-visible:outline-brand-600/30";
  return (
    <form ref={form} onSubmit={submit} className="space-y-4" aria-describedby={`${id}-intro`}>
      <p id={`${id}-intro`} className="text-sm text-slate-600">
        Une question, un problème, une tentative de fraude à signaler : l&apos;équipe Sentinelle vous répond ici et par mail.
        N&apos;indiquez jamais de mot de passe ni de code reçu par SMS.
      </p>
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium text-slate-900">Votre demande concerne</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {CUSTOMER_KINDS.map((k) => (
            <label key={k.value} className={`flex cursor-pointer flex-col rounded-lg border p-3 text-sm has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-brand-600/40 ${kind === k.value ? "border-brand-600 bg-brand-50" : "border-slate-200 bg-white hover:bg-slate-50"}`}>
              <span className="flex items-center gap-2 font-medium text-slate-900">
                <input type="radio" name="kind" value={k.value} checked={kind === k.value} onChange={() => setKind(k.value)} className="size-4 accent-brand-600" />
                {k.label}
              </span>
              <span className="mt-1 text-xs text-slate-600">{k.hint}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <label htmlFor={`${id}-subject`} className="mb-1.5 block text-sm font-medium text-slate-900">Sujet</label>
        <input id={`${id}-subject`} name="subject" required minLength={3} maxLength={200} className={`${fieldCls} h-10`} placeholder="En quelques mots" />
      </div>
      <div>
        <label htmlFor={`${id}-body`} className="mb-1.5 block text-sm font-medium text-slate-900">Message</label>
        <textarea id={`${id}-body`} name="body" required minLength={10} maxLength={10000} rows={6} className={`${fieldCls} py-2`} placeholder="Ce qui se passe, la page concernée, ce que vous avez déjà essayé…" />
      </div>
      <div>
        <label htmlFor={`${id}-file`} className="mb-1.5 block text-sm font-medium text-slate-900">
          Pièce jointe <span className="font-normal text-slate-500">(facultative)</span>
        </label>
        <input id={`${id}-file`} name="file" type="file" accept={ATTACHMENT_ACCEPT} aria-describedby={`${id}-file-hint`} className="block w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-sm file:font-medium hover:file:bg-slate-200" />
        <p id={`${id}-file-hint`} className="mt-1 text-xs text-slate-500">Capture d&apos;écran ou document : PNG, JPEG, WebP, PDF ou texte, 5 Mo au plus. Supprimée 90 jours après la clôture de la demande.</p>
      </div>
      <div aria-live="polite">{error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}</div>
      <button disabled={pending} className="inline-flex min-h-10 items-center rounded-full bg-brand-600 px-5 text-sm font-medium text-white hover:bg-brand-700 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:opacity-60">
        {pending ? "Envoi…" : "Envoyer ma demande"}
      </button>
    </form>
  );
}
