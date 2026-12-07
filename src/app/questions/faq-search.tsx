"use client";

import { useId, useState } from "react";
import { Search } from "lucide-react";

/** Minuscules sans accents : « donnees » trouve « données ». */
function norm(s: string) {
  return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

/**
 * Recherche dans les questions fréquentes. Filtre les <details> déjà rendus côté serveur dans `#targetId`
 * (chaque thème porte `data-faq-theme`). Sans JavaScript, toutes les questions restent visibles.
 * Le nombre de résultats est annoncé aux lecteurs d'écran (aria-live).
 */
export function FaqSearch({ targetId }: { targetId: string }) {
  const id = useId();
  const [query, setQuery] = useState("");
  const [count, setCount] = useState<number | null>(null);

  function filter(value: string) {
    setQuery(value);
    const root = document.getElementById(targetId);
    if (!root) return;
    const q = norm(value.trim());
    let found = 0;
    root.querySelectorAll<HTMLElement>("[data-faq-theme]").forEach((theme) => {
      let inTheme = 0;
      theme.querySelectorAll<HTMLDetailsElement>("details").forEach((d) => {
        const match = !q || norm(d.textContent ?? "").includes(q);
        d.hidden = !match;
        if (match) inTheme++;
        if (match && q.length >= 3) d.open = true;
        if (!q) d.open = false;
      });
      theme.hidden = inTheme === 0;
      found += inTheme;
    });
    setCount(q ? found : null);
  }

  return (
    <div role="search" className="rounded-2xl border border-brand-100 bg-white p-5 shadow-sm">
      <label htmlFor={id} className="font-semibold text-slate-900">Chercher une question</label>
      <p id={`${id}-aide`} className="mt-1 text-sm text-slate-600">Tapez un mot&nbsp;: la liste se filtre au fil de la frappe.</p>
      <div className="relative mt-3">
        <Search aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" />
        <input
          id={id}
          type="search"
          value={query}
          onChange={(e) => filter(e.target.value)}
          aria-describedby={`${id}-aide`}
          placeholder="IBAN, prix, mails, banque…"
          autoComplete="off"
          className="h-12 w-full rounded-xl border border-slate-300 bg-white pl-11 pr-4 text-base text-slate-900 placeholder:text-slate-500 focus-visible:border-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700"
        />
      </div>
      <p aria-live="polite" className="mt-3 min-h-6 text-sm text-slate-700">
        {count === null
          ? ""
          : count === 0
            ? "Aucune question ne correspond. Essayez un autre mot, ou consultez les guides « Que faire si… ? »."
            : `${count} question${count > 1 ? "s" : ""} trouvée${count > 1 ? "s" : ""}.`}
      </p>
    </div>
  );
}
