"use client";

import { useId, useState } from "react";
import { StaffForm } from "./staff-form";
import { saveRelease } from "../_actions/community";
import { SimpleMarkdown } from "@/components/community/simple-markdown";
import { AUDIENCE_LABELS, AUDIENCES, RELEASE_CATEGORY_LABELS, type Audience, type ReleaseCategory } from "@/core/community/shared";

const input = "h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm focus-visible:border-[#1a56cf] focus-visible:outline-3 focus-visible:outline-[#1a56cf]/20";
const label = "mb-1 block text-sm font-medium text-slate-800";

export type ReleaseDraft = { id: string; isNew: boolean; title: string; body: string; category: ReleaseCategory; audience: Audience };

/** Rédaction d'une note de version, avec un aperçu fidèle au rendu de la page publique « Nouveautés ». */
export function ReleaseForm({ initial }: { initial: ReleaseDraft }) {
  const uid = useId();
  // Gardé dans l'état : la page serveur peut se re-rendre (nouvel identifiant) sans créer de doublon
  const [id] = useState(initial.id);
  const [title, setTitle] = useState(initial.title);
  const [body, setBody] = useState(initial.body);
  const [category, setCategory] = useState<ReleaseCategory>(initial.category);
  const [audience, setAudience] = useState<Audience>(initial.audience);

  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <StaffForm action={saveRelease} submit={!initial.isNew ? "Enregistrer les modifications" : "Enregistrer le brouillon"}>
        <input type="hidden" name="id" value={id} />
        <div className="flex flex-wrap gap-3">
          <div>
            <label htmlFor={`${uid}-cat`} className={label}>Catégorie</label>
            <select id={`${uid}-cat`} name="category" className={input} value={category} onChange={(e) => setCategory(e.target.value as ReleaseCategory)}>
              {(Object.keys(RELEASE_CATEGORY_LABELS) as ReleaseCategory[]).map((c) => <option key={c} value={c}>{RELEASE_CATEGORY_LABELS[c]}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor={`${uid}-aud`} className={label}>Concerne</label>
            <select id={`${uid}-aud`} name="audience" className={input} value={audience} onChange={(e) => setAudience(e.target.value as Audience)}>
              {AUDIENCES.map((a) => <option key={a} value={a}>{AUDIENCE_LABELS[a]}</option>)}
            </select>
          </div>
        </div>
        <label htmlFor={`${uid}-title`} className={`${label} mt-3`}>Titre</label>
        <input id={`${uid}-title`} name="title" required minLength={3} maxLength={140} className={`${input} w-full`} value={title} onChange={(e) => setTitle(e.target.value)} />
        <label htmlFor={`${uid}-body`} className={`${label} mt-3`}>Texte</label>
        <textarea id={`${uid}-body`} name="body" rows={10} maxLength={8000} className={`${input} h-auto w-full py-2 font-mono text-[13px]`} value={body} onChange={(e) => setBody(e.target.value)} aria-describedby={`${uid}-hint`} />
        <p id={`${uid}-hint`} className="mt-1 text-xs leading-relaxed text-slate-500">
          Mise en forme simple : une ligne vide sépare les paragraphes, « - » en début de ligne fait une liste, **gras**, `code`, [lien](https://…) ou [lien](/page).
          Écrivez pour le client : ce qui change pour lui et où le trouver. Aucune donnée fictive, rien qui ne fonctionne pas encore.
        </p>
      </StaffForm>
      <section aria-labelledby={`${uid}-preview`} className="rounded-xl border border-dashed border-slate-300 p-4">
        <h3 id={`${uid}-preview`} className="text-xs font-semibold uppercase tracking-wide text-slate-500">Aperçu sur la page Nouveautés</h3>
        <p className="mt-3 text-sm font-medium text-[#1a56cf]">{RELEASE_CATEGORY_LABELS[category]}{audience !== "all" ? ` · ${AUDIENCE_LABELS[audience]}` : ""}</p>
        <p className="mt-1 font-semibold text-slate-900">{title || "Titre de la note"}</p>
        {body.trim() ? <SimpleMarkdown source={body} className="mt-2 text-[15px] leading-relaxed text-slate-600" /> : <p className="mt-2 text-sm text-slate-400">Le texte apparaîtra ici.</p>}
      </section>
    </div>
  );
}
