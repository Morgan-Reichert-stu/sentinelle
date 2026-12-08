"use client";

import { useId, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { StaffForm } from "./staff-form";
import { saveSurvey } from "../_actions/community";
import { AUDIENCE_LABELS, AUDIENCES, QUESTION_TYPE_LABELS, type Audience, type Question, type QuestionType } from "@/core/community/shared";

const input = "h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm focus-visible:border-[#1a56cf] focus-visible:outline-3 focus-visible:outline-[#1a56cf]/20";
const label = "mb-1 block text-sm font-medium text-slate-800";
const iconBtn = "grid h-9 w-9 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 focus-visible:outline-3 focus-visible:outline-[#1a56cf]/40";

const newId = () => Math.random().toString(36).slice(2, 10).padEnd(6, "0");

export type SurveyDraft = {
  id: string;
  isNew: boolean;
  title: string;
  description: string;
  audience: Audience;
  anonymous: boolean;
  closesAt: string; // valeur datetime-local (heure de Paris) ou ""
  questions: Question[];
  locked: boolean; // consultation déjà lancée : questions, public et anonymat figés
};

/**
 * Éditeur de consultation : informations générales et questions (choix unique, choix multiples, note 1-5, texte libre).
 * Les questions sont envoyées en JSON dans un champ caché et revalidées par le serveur (Zod).
 */
export function SurveyEditor({ initial }: { initial: SurveyDraft }) {
  const uid = useId();
  // Gardé dans l'état : la page serveur peut se re-rendre (nouvel identifiant) sans créer de doublon
  const [id] = useState(initial.id);
  const [title, setTitle] = useState(initial.title);
  const [description, setDescription] = useState(initial.description);
  const [audience, setAudience] = useState<Audience>(initial.audience);
  const [anonymous, setAnonymous] = useState(initial.anonymous);
  const [closesAt, setClosesAt] = useState(initial.closesAt);
  const [questions, setQuestions] = useState<Question[]>(initial.questions);
  const locked = initial.locked;

  const update = (i: number, patch: Partial<Question>) => setQuestions((qs) => qs.map((q, j) => (j === i ? { ...q, ...patch } : q)));
  const move = (i: number, d: -1 | 1) =>
    setQuestions((qs) => {
      const next = [...qs];
      [next[i], next[i + d]] = [next[i + d], next[i]];
      return next;
    });
  const add = (type: QuestionType) =>
    setQuestions((qs) => [...qs, { id: newId(), type, label: "", required: false, ...(type === "choice" || type === "multi" ? { options: ["", ""] } : {}) }]);

  return (
    <StaffForm action={saveSurvey} submit={!initial.isNew ? "Enregistrer les modifications" : "Enregistrer le brouillon"}>
      {/* Identifiant fixé par la page (nouveau brouillon compris) : un double enregistrement met à jour le même brouillon */}
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="questions" value={JSON.stringify(questions.map((q) => ({ ...q, options: q.type === "choice" || q.type === "multi" ? (q.options ?? []).map((o) => o.trim()).filter(Boolean) : undefined })))} />
      <input type="hidden" name="audience" value={audience} />
      <input type="hidden" name="anonymous" value={String(anonymous)} />

      <fieldset className="grid gap-4 lg:grid-cols-2">
        <legend className="sr-only">Informations générales</legend>
        <div className="lg:col-span-2">
          <label htmlFor={`${uid}-title`} className={label}>Titre (vu par les répondants)</label>
          <input id={`${uid}-title`} name="title" required minLength={3} maxLength={140} className={`${input} w-full`} value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div className="lg:col-span-2">
          <label htmlFor={`${uid}-desc`} className={label}>Introduction (facultatif)</label>
          <textarea id={`${uid}-desc`} name="description" rows={3} maxLength={2000} className={`${input} h-auto w-full py-2`} value={description} onChange={(e) => setDescription(e.target.value)} aria-describedby={`${uid}-desc-hint`} />
          <p id={`${uid}-desc-hint`} className="mt-1 text-xs text-slate-500">Dites pourquoi vous posez la question et combien de temps cela prend (ex. « 2 minutes »).</p>
        </div>
        <div>
          <label htmlFor={`${uid}-aud`} className={label}>Public visé</label>
          <select id={`${uid}-aud`} className={`${input} w-full`} value={audience} disabled={locked} onChange={(e) => setAudience(e.target.value as Audience)}>
            {AUDIENCES.map((a) => <option key={a} value={a}>{AUDIENCE_LABELS[a]}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor={`${uid}-close`} className={label}>Clôture automatique (facultatif, heure de Paris)</label>
          <input id={`${uid}-close`} name="closes_at" type="datetime-local" className={`${input} w-full`} value={closesAt} onChange={(e) => setClosesAt(e.target.value)} />
        </div>
        <div className="lg:col-span-2">
          <label className="flex items-start gap-2 text-sm text-slate-800">
            <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[#1a56cf]" checked={anonymous} disabled={locked} onChange={(e) => setAnonymous(e.target.checked)} />
            <span>
              <span className="font-medium">Réponses anonymes</span>
              <span className="block text-xs text-slate-500">Ni l&apos;entreprise ni la personne ne sont enregistrées, la date est arrondie au jour. Une seule réponse par personne reste garantie (empreinte chiffrée).</span>
            </span>
          </label>
        </div>
      </fieldset>

      {locked && (
        <p role="note" className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-950 ring-1 ring-amber-200">
          Consultation déjà lancée : les questions, le public et l&apos;anonymat sont figés pour que les résultats restent comparables. Dupliquez-la pour changer le questionnaire.
        </p>
      )}

      <fieldset className="mt-6" disabled={locked}>
        <legend className="font-heading text-[15px] font-semibold text-[#0d2556]">Questions ({questions.length})</legend>
        {questions.length === 0 && <p className="mt-2 text-sm text-slate-500">Aucune question pour l&apos;instant : ajoutez-en une avec les boutons ci-dessous.</p>}
        <ol className="mt-3 space-y-4">
          {questions.map((q, i) => {
            const qid = `${uid}-q${q.id}`;
            const hasOptions = q.type === "choice" || q.type === "multi";
            return (
              <li key={q.id} className="rounded-xl border border-slate-200 p-4">
                <div className="flex flex-wrap items-start gap-3">
                  <span className="mt-2 text-sm font-semibold text-slate-500" aria-hidden>{i + 1}.</span>
                  <div className="min-w-0 flex-1">
                    <label htmlFor={`${qid}-label`} className={label}>Question {i + 1} · {QUESTION_TYPE_LABELS[q.type]}</label>
                    <input id={`${qid}-label`} className={`${input} w-full`} maxLength={300} value={q.label} onChange={(e) => update(i, { label: e.target.value })} required />
                  </div>
                  <div className="mt-6 flex gap-1.5">
                    <button type="button" className={iconBtn} onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Monter la question ${i + 1}`}><ArrowUp aria-hidden className="h-4 w-4" /></button>
                    <button type="button" className={iconBtn} onClick={() => move(i, 1)} disabled={i === questions.length - 1} aria-label={`Descendre la question ${i + 1}`}><ArrowDown aria-hidden className="h-4 w-4" /></button>
                    <button type="button" className={iconBtn} onClick={() => setQuestions((qs) => qs.filter((_, j) => j !== i))} aria-label={`Supprimer la question ${i + 1}`}><Trash2 aria-hidden className="h-4 w-4" /></button>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-4 pl-6">
                  <div>
                    <label htmlFor={`${qid}-type`} className="sr-only">Type de la question {i + 1}</label>
                    <select id={`${qid}-type`} className={input} value={q.type} onChange={(e) => {
                      const type = e.target.value as QuestionType;
                      update(i, { type, options: type === "choice" || type === "multi" ? (q.options?.length ? q.options : ["", ""]) : undefined });
                    }}>
                      {(Object.keys(QUESTION_TYPE_LABELS) as QuestionType[]).map((t) => <option key={t} value={t}>{QUESTION_TYPE_LABELS[t]}</option>)}
                    </select>
                  </div>
                  <label className="flex items-center gap-2 text-sm text-slate-700">
                    <input type="checkbox" className="h-4 w-4 accent-[#1a56cf]" checked={q.required} onChange={(e) => update(i, { required: e.target.checked })} />
                    Réponse obligatoire
                  </label>
                </div>
                {hasOptions && (
                  <fieldset className="mt-3 pl-6">
                    <legend className="text-xs font-medium text-slate-500">Options proposées (2 à 12)</legend>
                    <ul className="mt-1.5 space-y-2">
                      {(q.options ?? []).map((o, k) => (
                        <li key={k} className="flex items-center gap-2">
                          <label htmlFor={`${qid}-o${k}`} className="sr-only">Option {k + 1} de la question {i + 1}</label>
                          <input id={`${qid}-o${k}`} className={`${input} w-full max-w-md`} maxLength={120} value={o} onChange={(e) => update(i, { options: (q.options ?? []).map((x, m) => (m === k ? e.target.value : x)) })} />
                          <button type="button" className={iconBtn} disabled={(q.options?.length ?? 0) <= 2} onClick={() => update(i, { options: (q.options ?? []).filter((_, m) => m !== k) })} aria-label={`Retirer l'option ${k + 1} de la question ${i + 1}`}>
                            <Trash2 aria-hidden className="h-4 w-4" />
                          </button>
                        </li>
                      ))}
                    </ul>
                    <button type="button" className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-[#1a56cf] hover:underline disabled:opacity-40" disabled={(q.options?.length ?? 0) >= 12} onClick={() => update(i, { options: [...(q.options ?? []), ""] })}>
                      <Plus aria-hidden className="h-4 w-4" /> Ajouter une option
                    </button>
                  </fieldset>
                )}
                {q.type === "rating" && <p className="mt-2 pl-6 text-xs text-slate-500">Le répondant choisit une note de 1 (pas du tout) à 5 (tout à fait). Les résultats affichent la moyenne et la répartition.</p>}
                {q.type === "text" && <p className="mt-2 pl-6 text-xs text-slate-500">Réponse libre (2 000 caractères au plus). Rappel affiché : ne pas y écrire d&apos;IBAN, de mot de passe ni de donnée personnelle.</p>}
              </li>
            );
          })}
        </ol>
        {!locked && questions.length < 30 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-sm text-slate-600">Ajouter :</span>
            {(Object.keys(QUESTION_TYPE_LABELS) as QuestionType[]).map((t) => (
              <button key={t} type="button" onClick={() => add(t)} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-3 focus-visible:outline-[#1a56cf]/40">
                <Plus aria-hidden className="h-4 w-4" /> {QUESTION_TYPE_LABELS[t]}
              </button>
            ))}
          </div>
        )}
      </fieldset>
    </StaffForm>
  );
}
