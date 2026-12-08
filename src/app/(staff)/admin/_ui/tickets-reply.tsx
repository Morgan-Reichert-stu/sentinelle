"use client";

import { startTransition, useActionState, useEffect, useId, useRef, useState } from "react";
import type { StaffActionResult } from "@/core/staff/staff";
import { replyTicket } from "../_actions/tickets";
import { inputCls, labelCls } from "./ui";

type Template = { id: string; title: string; body: string; help_url: string | null };

/**
 * Formulaire de réponse d'un ticket : réponse type insérée à l'endroit du curseur (modifiable avant envoi),
 * case « note interne » (jamais envoyée ni montrée au client : le formulaire passe en jaune pour le rappeler).
 */
export function TicketReplyForm({ ticketId, templates, canReplyCustomer, appUrl }: { ticketId: string; templates: Template[]; canReplyCustomer: boolean; appUrl: string }) {
  const [state, action, pending] = useActionState<StaffActionResult, FormData>(replyTicket, undefined);
  const [internal, setInternal] = useState(!canReplyCustomer);
  const area = useRef<HTMLTextAreaElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const id = useId();

  useEffect(() => {
    if (state?.ok) form.current?.reset();
  }, [state]);

  function insert(templateId: string) {
    const t = templates.find((x) => x.id === templateId);
    const el = area.current;
    if (!t || !el) return;
    const link = t.help_url ? `\n\nPour aller plus loin : ${t.help_url.startsWith("/") ? `${appUrl}${t.help_url}` : t.help_url}` : "";
    const text = t.body + link;
    const start = el.selectionStart ?? el.value.length;
    const end = el.selectionEnd ?? el.value.length;
    el.value = el.value.slice(0, start) + text + el.value.slice(end);
    el.focus();
    el.setSelectionRange(start + text.length, start + text.length);
  }

  return (
    <form
      ref={form}
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
      className={`rounded-2xl p-4 ring-1 ${internal ? "bg-amber-50 ring-amber-300" : "bg-white ring-slate-200"}`}
    >
      <input type="hidden" name="id" value={ticketId} />
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-60 flex-1">
          <label htmlFor={`${id}-tpl`} className={labelCls}>Réponse type</label>
          <select id={`${id}-tpl`} value="" onChange={(e) => insert(e.target.value)} className={`${inputCls} w-full`} aria-describedby={`${id}-tpl-hint`}>
            <option value="">{templates.length ? "Choisir une réponse type à insérer…" : "Aucune réponse type pour le moment"}</option>
            {templates.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
          </select>
          <p id={`${id}-tpl-hint`} className="mt-1 text-xs text-slate-500">Le texte est inséré à l&apos;endroit du curseur ; relisez-le et adaptez-le avant d&apos;envoyer.</p>
        </div>
        <div className="flex items-center gap-2 pb-6">
          <input
            id={`${id}-internal`}
            name="internal"
            type="checkbox"
            checked={internal}
            disabled={!canReplyCustomer}
            onChange={(e) => setInternal(e.target.checked)}
            className="size-4 accent-amber-600"
          />
          <label htmlFor={`${id}-internal`} className="text-sm font-medium text-slate-800">Note interne (invisible du client)</label>
        </div>
      </div>
      <label htmlFor={`${id}-body`} className={`${labelCls} mt-3`}>{internal ? "Note pour l'équipe" : "Message au client"}</label>
      <textarea
        ref={area}
        id={`${id}-body`}
        name="body"
        rows={7}
        required
        minLength={2}
        maxLength={10000}
        className={`${inputCls} h-auto w-full py-2 leading-relaxed`}
        placeholder={internal ? "Contexte, pistes, ce qui a été vérifié… (jamais envoyé au client)" : "Bonjour, … (vouvoiement, phrases courtes, l'action à faire)"}
      />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className={`inline-flex min-h-10 items-center rounded-md px-4 text-sm font-semibold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#1a56cf] disabled:opacity-60 ${internal ? "bg-amber-600 text-white hover:bg-amber-700" : "bg-[#1a56cf] text-white hover:bg-[#1647ad]"}`}
        >
          {pending ? "En cours…" : internal ? "Ajouter la note interne" : "Envoyer au client"}
        </button>
        {!internal && <span className="text-xs text-slate-500">Le client reçoit un mail et le ticket passe « En attente du client ».</span>}
        <p aria-live="polite" className={`text-sm ${state?.ok ? "text-emerald-700" : "text-red-700"}`}>{state?.message}</p>
      </div>
    </form>
  );
}
