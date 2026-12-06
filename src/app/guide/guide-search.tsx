"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Search, X } from "lucide-react";
import { GUIDE_SITUATIONS, normalizeForSearch, searchText } from "@/core/guide/situations";

const INDEX = GUIDE_SITUATIONS.map((s) => ({ s, text: searchText(s) }));
const SUGGESTIONS = ["RIB", "patron", "lien", "facture", "SMS", "mot de passe"];

/** Recherche par mots-clés + grille des fiches. « J'ai déjà payé » est affichée en haut de page, hors grille (sauf si on la cherche). */
export function GuideSearch() {
  const [query, setQuery] = useState("");
  const q = normalizeForSearch(query.trim());

  const results = useMemo(() => {
    if (!q) return GUIDE_SITUATIONS.filter((s) => s.slug !== "deja-paye");
    const words = q.split(/\s+/).filter(Boolean);
    return INDEX.filter(({ text }) => words.every((w) => text.includes(w))).map(({ s }) => s);
  }, [q]);

  return (
    <section aria-labelledby="guide-list-title">
      <h2 id="guide-list-title" className="sr-only">
        Toutes les situations
      </h2>

      <div className="space-y-2.5">
        <label htmlFor="guide-q" className="block text-sm font-medium text-slate-700">
          Rechercher une situation
        </label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" aria-hidden />
          <input
            id="guide-q"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ex. : nouveau RIB, SMS de la banque…"
            autoComplete="off"
            className="h-11 w-full rounded-md border border-slate-300 bg-white pl-11 pr-11 text-base text-slate-900 outline-none placeholder:text-slate-400 focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
              aria-label="Effacer la recherche"
            >
              <X className="h-5 w-5" aria-hidden />
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm" aria-label="Recherches fréquentes">
          <span className="text-slate-400">Fréquent :</span>
          {SUGGESTIONS.map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => setQuery(w)}
              className="text-sm text-slate-600 underline-offset-2 hover:text-brand-700 hover:underline"
            >
              {w}
            </button>
          ))}
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {q ? `${results.length} situation${results.length > 1 ? "s" : ""} trouvée${results.length > 1 ? "s" : ""}` : ""}
      </p>

      <h2 className="mt-8 text-xl font-semibold text-slate-900">{q ? "Résultats" : "Toutes les situations"}</h2>
      {results.length === 0 ? (
        <p className="mt-3 text-[15px] text-slate-600">
          Aucune fiche ne correspond.{" "}
          <button type="button" onClick={() => setQuery("")} className="font-medium text-brand-700 underline underline-offset-2">Voir toutes les situations</button>
        </p>
      ) : (
        <ul key={q} className="mt-2 divide-y divide-slate-200 border-y border-slate-200">
          {results.map((s) => (
            <li key={s.slug}>
              <Link href={`/guide/${s.slug}`} className="group flex items-center justify-between gap-4 py-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-200">
                <span className="min-w-0">
                  <span className="block text-base font-semibold text-slate-900 group-hover:text-brand-700">{s.title}</span>
                  <span className="mt-0.5 block text-sm leading-relaxed text-slate-500">{s.oneLiner}</span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-brand-700" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
