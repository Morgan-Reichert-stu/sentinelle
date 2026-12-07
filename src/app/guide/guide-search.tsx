"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search, X } from "lucide-react";
import { Alveole } from "@/components/site/kit";
import { GuideIcon } from "@/components/guide/learn-more-link";
import { GUIDE_SITUATIONS, normalizeForSearch, searchText } from "@/core/guide/situations";

const INDEX = GUIDE_SITUATIONS.map((s) => ({ s, text: searchText(s) }));
const SUGGESTIONS = ["RIB", "président", "lien", "facture", "SMS", "mot de passe"];

/**
 * Recherche par mots-clés + liste des fiches.
 * « J'ai déjà payé » est mise en avant dans l'en-tête de page, hors liste (sauf si on la cherche).
 */
export function GuideSearch() {
  const [query, setQuery] = useState("");
  const q = normalizeForSearch(query.trim());

  const results = useMemo(() => {
    if (!q) return GUIDE_SITUATIONS.filter((s) => s.slug !== "deja-paye");
    const words = q.split(/\s+/).filter(Boolean);
    return INDEX.filter(({ text }) => words.every((w) => text.includes(w))).map(({ s }) => s);
  }, [q]);

  return (
    <div>
      <h2 id="guide-list-title" className="max-w-3xl text-balance text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
        Trouvez votre situation
      </h2>

      <div role="search" className="mt-6 max-w-2xl rounded-2xl border border-brand-100 bg-brand-50 p-4 sm:p-5">
        <label htmlFor="guide-q" className="block font-semibold text-slate-900">
          Décrivez ce qui vous arrive en un ou deux mots
        </label>
        <div className="relative mt-3">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" aria-hidden />
          <input
            id="guide-q"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ex. : nouveau RIB"
            autoComplete="off"
            aria-describedby="guide-q-hint"
            className="h-14 w-full rounded-xl border border-slate-300 bg-white pl-12 pr-14 text-lg text-slate-900 placeholder:text-slate-500 focus:border-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute right-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-brand-700"
              aria-label="Effacer la recherche"
            >
              <X className="h-5 w-5" aria-hidden />
            </button>
          )}
        </div>
        <p id="guide-q-hint" className="sr-only">La liste des situations se met à jour pendant la saisie.</p>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          <span id="guide-suggestions" className="text-slate-600">Recherches fréquentes :</span>
          <ul aria-labelledby="guide-suggestions" className="flex flex-wrap gap-2">
            {SUGGESTIONS.map((w) => (
              <li key={w}>
                <button
                  type="button"
                  onClick={() => setQuery(w)}
                  aria-pressed={query === w}
                  className="min-h-11 rounded-full border border-brand-200 bg-white px-4 text-sm font-medium text-brand-800 hover:border-brand-400 hover:bg-brand-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 aria-pressed:border-brand-700 aria-pressed:bg-brand-700 aria-pressed:text-white"
                >
                  {w}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {q ? `${results.length} situation${results.length > 1 ? "s" : ""} trouvée${results.length > 1 ? "s" : ""}` : ""}
      </p>

      <h3 className="mt-12 text-xl font-semibold text-slate-900">{q ? "Résultats" : "Toutes les situations"}</h3>
      {results.length === 0 ? (
        <p className="mt-3 leading-relaxed text-slate-700">
          Aucune fiche ne correspond.{" "}
          <button type="button" onClick={() => setQuery("")} className="font-medium text-brand-700 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-brand-700">
            Voir toutes les situations
          </button>
        </p>
      ) : (
        <ul className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {results.map((s) => (
            <li key={s.slug}>
              <Link
                href={`/guide/${s.slug}`}
                className="group flex h-full gap-4 rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-brand-300 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 motion-reduce:transition-none"
              >
                <Alveole tone={s.slug === "deja-paye" ? "beacon" : "night"} className={`h-11 w-10 ${s.slug === "deja-paye" ? "text-brand-900" : "text-white"}`}>
                  <GuideIcon name={s.icon} className="h-4.5 w-4.5" />
                </Alveole>
                <span className="min-w-0">
                  <span className="block font-semibold text-slate-900 group-hover:text-brand-700 group-hover:underline group-hover:underline-offset-4">{s.title}</span>
                  <span className="mt-1 block text-[15px] leading-relaxed text-slate-600">{s.oneLiner}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
