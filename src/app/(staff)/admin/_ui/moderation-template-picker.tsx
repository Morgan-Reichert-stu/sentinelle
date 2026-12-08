"use client";

import { useId } from "react";

export type PickerTemplate = { id: string; title: string; body: string; sanction_kind?: string | null };

/**
 * Choix d'un modèle (décision ou motif) qui pré-remplit un champ du formulaire voisin.
 * `targetId` : identifiant du champ texte à remplir ; `kindTargetId` (facultatif) : liste du type de sanction à régler.
 * Le texte reste modifiable avant l'envoi.
 */
export function TemplatePicker({ templates, targetId, kindTargetId, label = "Partir d'un modèle" }: { templates: PickerTemplate[]; targetId: string; kindTargetId?: string; label?: string }) {
  const id = useId();
  if (!templates.length) return null;
  return (
    <div className="mb-2">
      <label htmlFor={id} className="mb-1 block text-xs font-medium text-slate-600">{label}</label>
      <select
        id={id}
        defaultValue=""
        aria-describedby={`${id}-hint`}
        className="h-9 max-w-full rounded-full border border-slate-300 bg-white px-3 text-sm focus-visible:outline-3 focus-visible:outline-[#1a56cf]/20"
        onChange={(e) => {
          const t = templates.find((x) => x.id === e.target.value);
          if (!t) return;
          const field = document.getElementById(targetId) as HTMLInputElement | HTMLTextAreaElement | null;
          if (field) {
            field.value = t.body;
            field.focus();
          }
          if (kindTargetId && t.sanction_kind) {
            const sel = document.getElementById(kindTargetId) as HTMLSelectElement | null;
            if (sel && [...sel.options].some((o) => o.value === t.sanction_kind)) sel.value = t.sanction_kind;
          }
        }}
      >
        <option value="">— Choisir un modèle —</option>
        {templates.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
      </select>
      <span id={`${id}-hint`} className="sr-only">Le texte du modèle remplace le contenu du champ, que vous pouvez ensuite modifier.</span>
    </div>
  );
}
