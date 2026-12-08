"use client";

import Link from "next/link";
import { startTransition, useActionState, useEffect, useRef } from "react";
import { CheckCircle2 } from "lucide-react";
import type { Question } from "@/core/community/shared";
import { submitSurvey, type SurveyFormState } from "./actions";

const RATING_HINT: Record<number, string> = { 1: "pas du tout", 3: "moyennement", 5: "tout à fait" };

/** Formulaire de réponse : un groupe (fieldset + legend) par question, erreurs reliées au champ, merci en fin d'envoi. */
export function SurveyForm({ surveyId, questions }: { surveyId: string; questions: Question[] }) {
  const [state, action, pending] = useActionState<SurveyFormState, FormData>(submitSurvey, undefined);
  const thanks = useRef<HTMLDivElement>(null);
  const summary = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (state?.ok) thanks.current?.focus();
    else if (state?.message) summary.current?.focus();
  }, [state]);

  if (state?.ok) {
    return (
      <div ref={thanks} tabIndex={-1} role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-emerald-950 outline-none">
        <p className="flex items-center gap-2 text-lg font-semibold">
          <CheckCircle2 aria-hidden className="h-6 w-6 text-emerald-700" /> {state.message}
        </p>
        <p className="mt-2 text-sm">Vos réponses aident l&apos;équipe Sentinelle à décider des prochaines améliorations. Les résultats sont lus de façon agrégée.</p>
        <Link href="/" className="mt-4 inline-flex min-h-10 items-center rounded-md bg-[#1a56cf] px-4 text-sm font-semibold text-white hover:bg-[#1647ad]">
          Revenir à l&apos;accueil
        </Link>
      </div>
    );
  }

  const err = (id: string) => state?.errors?.[id];

  return (
    <form
      noValidate
      className="space-y-6"
      onSubmit={(ev) => {
        // Envoi manuel : React ne vide pas le formulaire, les réponses restent en place si une erreur est signalée
        ev.preventDefault();
        const data = new FormData(ev.currentTarget);
        startTransition(() => action(data));
      }}
    >
      <input type="hidden" name="survey_id" value={surveyId} />
      {state?.message && (
        <p ref={summary} tabIndex={-1} role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900 outline-none">
          {state.message}
        </p>
      )}
      <p className="text-sm text-slate-500">Les questions marquées « obligatoire » doivent être remplies ; les autres sont facultatives.</p>

      {questions.map((q, i) => {
        const name = `q_${q.id}`;
        const errorId = `${name}-error`;
        const e = err(q.id);
        const legend = (
          <legend className="text-base font-semibold text-slate-900">
            <span className="text-slate-500">{i + 1}. </span>
            {q.label}
            {q.required ? <span className="ml-2 text-xs font-medium text-red-700">(obligatoire)</span> : <span className="ml-2 text-xs font-normal text-slate-500">(facultatif)</span>}
          </legend>
        );
        const errorLine = e && <p id={errorId} className="mt-2 text-sm font-medium text-red-700">{e}</p>;
        const box = `rounded-xl border bg-white p-5 ${e ? "border-red-300" : "border-slate-200"}`;

        if (q.type === "text") {
          return (
            <div key={q.id} className={box}>
              <label htmlFor={name} className="block text-base font-semibold text-slate-900">
                <span className="text-slate-500">{i + 1}. </span>
                {q.label}
                {q.required ? <span className="ml-2 text-xs font-medium text-red-700">(obligatoire)</span> : <span className="ml-2 text-xs font-normal text-slate-500">(facultatif)</span>}
              </label>
              <p id={`${name}-hint`} className="mt-1 text-xs text-slate-500">N&apos;y écrivez ni IBAN, ni mot de passe, ni donnée personnelle (nom d&apos;un client, téléphone…).</p>
              <textarea
                id={name}
                name={name}
                rows={4}
                maxLength={2000}
                required={q.required}
                aria-invalid={e ? true : undefined}
                aria-describedby={[`${name}-hint`, e ? errorId : ""].filter(Boolean).join(" ")}
                className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus-visible:border-[#1a56cf] focus-visible:outline-3 focus-visible:outline-[#1a56cf]/30"
              />
              {errorLine}
            </div>
          );
        }

        if (q.type === "rating") {
          return (
            <fieldset key={q.id} className={box} aria-describedby={e ? errorId : undefined} aria-invalid={e ? true : undefined}>
              {legend}
              <p className="mt-1 text-xs text-slate-500">De 1 (pas du tout) à 5 (tout à fait).</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {[1, 2, 3, 4, 5].map((v) => (
                  <label key={v} className="flex min-h-11 min-w-16 cursor-pointer flex-col items-center justify-center rounded-lg border border-slate-300 px-3 py-1.5 text-sm has-[:checked]:border-[#1a56cf] has-[:checked]:bg-[#eef3fd] has-[:checked]:font-semibold has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-[#1a56cf]/40">
                    <input type="radio" name={name} value={v} required={q.required} className="sr-only" />
                    <span className="text-base">{v}</span>
                    {RATING_HINT[v] && <span className="text-[11px] text-slate-500">{RATING_HINT[v]}</span>}
                  </label>
                ))}
              </div>
              {errorLine}
            </fieldset>
          );
        }

        const multi = q.type === "multi";
        return (
          <fieldset key={q.id} className={box} aria-describedby={e ? errorId : undefined} aria-invalid={e ? true : undefined}>
            {legend}
            {multi && <p className="mt-1 text-xs text-slate-500">Plusieurs réponses possibles.</p>}
            <div className="mt-3 space-y-2">
              {(q.options ?? []).map((o, k) => (
                <label key={k} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-slate-200 px-3 py-2 text-sm hover:bg-slate-50 has-[:checked]:border-[#1a56cf] has-[:checked]:bg-[#eef3fd]">
                  <input type={multi ? "checkbox" : "radio"} name={name} value={o} required={!multi && q.required} className="h-4 w-4 accent-[#1a56cf]" />
                  {o}
                </label>
              ))}
            </div>
            {errorLine}
          </fieldset>
        );
      })}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex min-h-11 items-center rounded-md bg-[#1a56cf] px-5 text-sm font-semibold text-white hover:bg-[#1647ad] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#1a56cf] disabled:opacity-60"
        >
          {pending ? "Envoi en cours…" : "Envoyer mes réponses"}
        </button>
        <p className="text-xs text-slate-500">Une seule réponse par personne : vous ne pourrez pas la modifier ensuite.</p>
      </div>
    </form>
  );
}
