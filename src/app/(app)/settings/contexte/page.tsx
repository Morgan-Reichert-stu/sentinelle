import type { Metadata } from "next";
import { BookOpen, RefreshCw, Search } from "lucide-react";
import { can } from "@/core/auth/permissions";
import { getSession } from "@/core/auth/session";
import { DIMENSIONS } from "@/core/context/compose";
import { searchClientContext } from "@/core/context/search";
import { createClient } from "@/lib/supabase/server";
import { PageHeader, cn } from "@/components/ui";
import { refreshContextNow } from "./actions";

export const metadata: Metadata = { title: "Ce que savent les agents" };

/**
 * CONTEXTE CLIENT — ce que le chef d'orchestre sait de l'entreprise, fiche par fiche.
 * Lecture : tout membre (RLS). Reconstruction : réglages. Recherche : la même que celle des agents.
 */
export default async function ContextPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const session = await getSession();
  const { q } = await searchParams;
  const query = (q ?? "").trim().slice(0, 200);
  const supabase = await createClient();
  const { data: rows } = await supabase.from("org_context_chunks").select("id, dimension, key, title, body, source, refreshed_at").eq("organization_id", session.organization.id).order("key");
  const hits = query ? await searchClientContext(session.organization.id, query, 5) : [];
  const refreshed = rows?.[0]?.refreshed_at;
  const byDimension = new Map(DIMENSIONS.map((d) => [d.id, (rows ?? []).filter((r) => r.dimension === d.id)]));

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-6 py-6 xl:px-8">
      <PageHeader
        title="Ce que savent les agents"
        description="Le chef d'orchestre rassemble chaque jour ce qui compte pour juger une situation chez vous : identité, juridique, activité, finances, équipe, réseau, sécurité, conformité. Il s'en sert pour éclairer chaque analyse ; il ne change jamais le score, ce sont les règles qui décident."
      />

      <section className="flex flex-wrap items-center gap-3 rounded-3xl bg-surface-2/70 p-4 text-sm text-slate-600">
        <BookOpen className="h-4 w-4 text-brand-600" />
        <span className="flex-1">
          {rows?.length ? `${rows.length} fiches · mises à jour le ${new Date(refreshed!).toLocaleString("fr-FR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}` : "Pas encore de fiches : elles sont créées à la première analyse, ou maintenant."}
          {" "}Sources : votre espace Sentinelle et les registres officiels. Jamais le contenu de vos mails.
        </span>
        {can(session.member.role, "settings.manage") && (
          <form action={refreshContextNow}>
            <button className="inline-flex items-center gap-2 rounded-2xl bg-white px-4 py-2 font-medium text-slate-700 ring-1 ring-slate-200 hover:bg-surface-2"><RefreshCw className="h-4 w-4" /> Mettre à jour</button>
          </form>
        )}
      </section>

      <section data-context-search className="rounded-3xl border border-slate-200 p-5">
        <form className="flex gap-2" role="search">
          <label htmlFor="context-q" className="sr-only">Chercher dans le contexte</label>
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input id="context-q" name="q" defaultValue={query} placeholder="Ex. : paiement fournisseur, absence, procédure collective…" className="w-full rounded-2xl border-0 py-2.5 pl-9 pr-3 text-sm ring-1 ring-slate-200 focus:ring-2 focus:ring-brand-600" />
          </div>
          <button className="rounded-2xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800">Chercher</button>
        </form>
        <p className="mt-2 text-xs text-slate-500">La même recherche que celle des agents : ils y piochent les fiches utiles à la situation analysée.</p>
        {query && (
          <ol className="mt-4 space-y-2">
            {hits.length ? hits.map((h, i) => (
              <li key={h.id} className="rounded-2xl bg-surface-2/60 p-3 text-sm">
                <p className="font-medium text-slate-900">{i + 1}. {h.title} <span className="text-xs font-normal text-slate-500">· {DIMENSIONS.find((d) => d.id === h.dimension)?.label}</span></p>
                <p className="mt-1 text-slate-600">{h.body}</p>
              </li>
            )) : <li className="text-sm text-slate-500">Aucune fiche ne correspond.</li>}
          </ol>
        )}
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        {DIMENSIONS.map((d) => {
          const items = byDimension.get(d.id) ?? [];
          return (
            <section key={d.id} data-dimension={d.id} className={cn("rounded-3xl border p-5", items.length ? "border-slate-200" : "border-dashed border-slate-200")}>
              <h2 className="text-base font-semibold text-slate-900">{d.label}</h2>
              <p className="text-xs text-slate-500">{d.hint}</p>
              <div className="mt-3 space-y-3">
                {items.length ? items.map((r) => (
                  <article key={r.id}>
                    <h3 className="text-sm font-medium text-slate-800">{r.title}</h3>
                    <p className="mt-0.5 text-sm leading-relaxed text-slate-600">{r.body}</p>
                    <p className="mt-1 text-[11px] text-slate-400">Source : {r.source}</p>
                  </article>
                )) : <p className="text-sm text-slate-400">Rien pour l&apos;instant.</p>}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
