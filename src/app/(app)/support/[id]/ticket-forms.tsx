"use client";

import { useActionState, useEffect, useId, useRef, useState } from "react";
import type { ActionResult } from "@/lib/action-state";
import { rateSupport, replySupport } from "../actions";

function Result({ state }: { state: ActionResult }) {
  return (
    <div aria-live="polite" className="text-sm">
      {state?.error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-red-700">{state.error}</p>}
      {state?.ok && <p className="rounded-xl bg-emerald-50 px-3 py-2 text-emerald-800">{state.ok}</p>}
    </div>
  );
}

const btn = "inline-flex min-h-10 items-center rounded-full bg-brand-600 px-5 text-sm font-medium text-white hover:bg-brand-700 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:opacity-60";

export function ReplyForm({ ticketId, reopen }: { ticketId: string; reopen: boolean }) {
  const [state, action, pending] = useActionState(replySupport, undefined);
  const form = useRef<HTMLFormElement>(null);
  const id = useId();
  useEffect(() => {
    if (state?.ok) form.current?.reset();
  }, [state]);
  return (
    <form ref={form} action={action} className="space-y-3">
      <input type="hidden" name="id" value={ticketId} />
      <label htmlFor={`${id}-body`} className="block text-sm font-medium text-slate-900">Votre message</label>
      <textarea id={`${id}-body`} name="body" required minLength={2} maxLength={10000} rows={5} className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus-visible:border-brand-600 focus-visible:outline-3 focus-visible:outline-brand-600/30" />
      {reopen && <p className="text-xs text-slate-500">Cette demande est résolue : votre message la rouvrira.</p>}
      <button disabled={pending} className={btn}>{pending ? "Envoi…" : "Envoyer"}</button>
      <Result state={state} />
    </form>
  );
}

const SCORES = [
  { v: 1, label: "Pas du tout satisfait" },
  { v: 2, label: "Peu satisfait" },
  { v: 3, label: "Moyennement satisfait" },
  { v: 4, label: "Satisfait" },
  { v: 5, label: "Très satisfait" },
];

export function RatingForm({ ticketId }: { ticketId: string }) {
  const [state, action, pending] = useActionState(rateSupport, undefined);
  const [score, setScore] = useState(0);
  const id = useId();
  if (state?.ok) return <Result state={state} />;
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="id" value={ticketId} />
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-slate-900">La réponse vous a-t-elle aidé ?</legend>
        <div className="flex flex-wrap gap-2">
          {SCORES.map((s) => (
            <label key={s.v} className={`flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-brand-600/40 ${score === s.v ? "border-brand-600 bg-brand-50 font-semibold text-brand-800" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"}`}>
              <input type="radio" name="score" value={s.v} required checked={score === s.v} onChange={() => setScore(s.v)} className="sr-only" />
              <span aria-hidden="true">{"★".repeat(s.v)}</span>
              <span className="sr-only">{s.v} sur 5 : </span>
              <span className="text-xs">{s.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <label htmlFor={`${id}-comment`} className="block text-sm font-medium text-slate-900">Un commentaire <span className="font-normal text-slate-500">(facultatif)</span></label>
      <textarea id={`${id}-comment`} name="comment" maxLength={1000} rows={2} className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus-visible:border-brand-600 focus-visible:outline-3 focus-visible:outline-brand-600/30" />
      <button disabled={pending || score === 0} className={btn}>{pending ? "Envoi…" : "Donner mon avis"}</button>
      <Result state={state} />
    </form>
  );
}
