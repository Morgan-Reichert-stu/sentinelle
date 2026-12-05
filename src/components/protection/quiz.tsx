"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { CheckCircle2, PartyPopper, XCircle } from "lucide-react";
import type { QuizQuestion } from "@/core/training/modules";
import { cn } from "@/lib/utils";

/** Quiz de 3 questions : correction expliquée, score enregistré à la fin. */
export function Quiz({ questions, moduleId, alertId, save }: { questions: QuizQuestion[]; moduleId: string; alertId?: string; save: (f: FormData) => Promise<void> }) {
  const [answers, setAnswers] = useState<(number | null)[]>(questions.map(() => null));
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();
  const score = answers.filter((a, i) => a === questions[i].answer).length;
  const complete = answers.every((a) => a !== null);

  const finish = () =>
    start(async () => {
      const f = new FormData();
      f.set("moduleId", moduleId);
      if (alertId) f.set("alertId", alertId);
      f.set("score", String(score));
      f.set("total", String(questions.length));
      await save(f);
      setDone(true);
    });

  return (
    <div className="space-y-4">
      {questions.map((q, qi) => (
        <fieldset key={qi} className="rounded-2xl border bg-card p-5">
          <legend className="sr-only">Question {qi + 1}</legend>
          <p className="mb-3 font-medium">{qi + 1}. {q.q}</p>
          <div className="space-y-2">
            {q.options.map((o, oi) => {
              const chosen = answers[qi] === oi;
              const right = done && oi === q.answer;
              const wrong = done && chosen && oi !== q.answer;
              return (
                <button
                  key={oi}
                  type="button"
                  disabled={done}
                  onClick={() => setAnswers((a) => a.map((v, i) => (i === qi ? oi : v)))}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition",
                    right ? "border-emerald-300 bg-emerald-50" : wrong ? "border-red-300 bg-red-50" : chosen ? "border-brand-400 bg-brand-50" : "hover:bg-surface-2",
                  )}
                >
                  <span className={cn("flex size-5 shrink-0 items-center justify-center rounded-full border", chosen && "border-brand-600 bg-brand-600")} />
                  <span className="flex-1">{o}</span>
                  {right && <CheckCircle2 className="size-4 text-emerald-600" />}
                  {wrong && <XCircle className="size-4 text-red-600" />}
                </button>
              );
            })}
          </div>
          {done && <p className="mt-3 rounded-xl bg-surface-2/70 px-3 py-2 text-sm text-muted-foreground">{q.explain}</p>}
        </fieldset>
      ))}

      {!done ? (
        <button disabled={!complete || pending} onClick={finish} className="rounded-full bg-brand-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50">
          {pending ? "Correction…" : complete ? "Valider mes réponses" : "Répondez aux 3 questions"}
        </button>
      ) : (
        <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-emerald-50 p-5 text-emerald-900">
          <PartyPopper className="size-6" />
          <p className="flex-1 font-semibold">{score === questions.length ? "Parfait, vous avez les bons réflexes !" : `${score}/${questions.length} : relisez les explications, c'est comme ça qu'on progresse.`}</p>
          <Link href="/protection/formations" className="rounded-full bg-white px-4 py-2 text-sm font-medium text-emerald-800 ring-1 ring-emerald-200">Retour aux formations</Link>
        </div>
      )}
    </div>
  );
}
