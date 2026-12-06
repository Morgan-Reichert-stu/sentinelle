"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Search, X } from "lucide-react";
import { GUIDE_SITUATIONS, GUIDE_TONES, normalizeForSearch, searchText } from "@/core/guide/situations";
import { GuideIcon } from "@/components/guide/learn-more-link";
import { cn } from "@/lib/utils";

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
    <section aria-labelledby="guide-list-title" className="space-y-5">
      <h2 id="guide-list-title" className="sr-only">
        Toutes les situations
      </h2>

      <div className="space-y-2.5">
        <label htmlFor="guide-q" className="block text-base font-semibold text-slate-800">
          Que se passe-t-il ?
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
            className="h-14 w-full rounded-2xl border border-slate-200 bg-white pl-12 pr-12 text-base text-slate-900 shadow-sm outline-none placeholder:text-slate-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-100"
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
        <div className="flex flex-wrap gap-2" aria-label="Recherches fréquentes">
          {SUGGESTIONS.map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => setQuery(w)}
              className="rounded-full bg-white px-3 py-1.5 text-sm text-slate-700 ring-1 ring-slate-200 hover:bg-brand-50 hover:text-brand-700"
            >
              {w}
            </button>
          ))}
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {q ? `${results.length} situation${results.length > 1 ? "s" : ""} trouvée${results.length > 1 ? "s" : ""}` : ""}
      </p>

      {results.length === 0 ? (
        <div className="rounded-3xl bg-white p-8 text-center ring-1 ring-slate-200">
          <p className="text-4xl" aria-hidden>
            🤔
          </p>
          <p className="mt-3 text-base font-semibold text-slate-800">Aucune fiche ne correspond.</p>
          <p className="mt-1 text-sm text-slate-600">Essayez un autre mot, ou parcourez toutes les situations.</p>
          <button type="button" onClick={() => setQuery("")} className="mt-4 rounded-full bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">
            Voir toutes les situations
          </button>
        </div>
      ) : (
        <ul key={q} className="stagger grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((s) => {
            const tone = GUIDE_TONES[s.tone];
            return (
              <li key={s.slug}>
                <Link
                  href={`/guide/${s.slug}`}
                  className="group flex h-full items-start gap-4 rounded-3xl bg-white p-5 ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:shadow-lg hover:ring-brand-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-200"
                >
                  <span className={cn("flex h-14 w-14 shrink-0 items-center justify-center rounded-full", tone.circle)}>
                    <GuideIcon name={s.icon} className="h-7 w-7" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-lg font-bold leading-snug text-slate-900">{s.shortTitle}</span>
                    <span className="mt-1 block text-sm leading-relaxed text-slate-600">{s.oneLiner}</span>
                    <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand-700">
                      Que faire ? <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" aria-hidden />
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
