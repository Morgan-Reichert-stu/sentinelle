import type { Metadata } from "next";
import Link from "next/link";
import { Building2, Plus, Search } from "lucide-react";
import { getSession } from "@/core/auth/session";
import { can } from "@/core/auth/permissions";
import { directoryStats, searchDirectory } from "@/core/directory/directory";
import { createClient } from "@/lib/supabase/server";
import { longDate } from "@/lib/format";
import { Avatar, Badge, PageHeader } from "@/components/ui";
import { LevelBadge } from "@/components/network/level-badge";
import { addFromDirectory } from "./actions";

export const metadata: Metadata = { title: "Annuaire des entreprises" };

const SUGGESTIONS = ["Transports", "Imprimerie", "Lyon", "812456788"];

/** Annuaire : toutes les entreprises (base Sirene), celles du réseau en premier. */
export default async function DirectoryPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const session = await getSession();
  const supabase = await createClient();
  const [hits, stats, { data: mine }] = await Promise.all([
    searchDirectory(q),
    directoryStats(),
    supabase.from("counterparties").select("id, siren").eq("organization_id", session.organization.id).not("siren", "is", null),
  ]);
  const mineBySiren = new Map((mine ?? []).map((c) => [c.siren!, c.id]));
  const canAdd = can(session.member.role, "contacts.write");

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-6 py-6 xl:px-8">
      <PageHeader
        title="Annuaire des entreprises"
        description="Retrouvez n'importe quelle entreprise par son nom, son SIREN ou son domaine. Celles qui sont certifiées sur Sentinelle apparaissent en premier."
      />

      <form className="flex gap-2">
        <label className="relative flex-1">
          <span className="sr-only">Rechercher une entreprise</span>
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input name="q" defaultValue={q} autoFocus placeholder="Nom, SIREN (9 chiffres) ou domaine (ex. trr-transports.fr)" className="h-12 w-full rounded-2xl border border-slate-200 bg-white pl-11 pr-4 text-sm outline-none focus-visible:border-brand-400 focus-visible:ring-3 focus-visible:ring-brand-100" />
        </label>
        <button className="rounded-2xl bg-brand-600 px-5 text-sm font-medium text-white hover:bg-brand-700">Rechercher</button>
      </form>

      <p className="text-xs text-slate-500">
        {stats.companies.toLocaleString("fr-FR")} entreprises importées de la base Sirene · {stats.certified} certifiées sur Sentinelle
        {stats.importedAt && ` · mis à jour le ${longDate(stats.importedAt)}`}. Source : INSEE, base Sirene (Licence Ouverte). Entrepreneurs individuels et unités non diffusibles exclus.
      </p>

      {!q && (
        <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
          Essayez :
          {SUGGESTIONS.map((s) => <Link key={s} href={`/annuaire?q=${encodeURIComponent(s)}`} className="rounded-full bg-surface-2 px-3 py-1 text-slate-700 hover:bg-brand-50">{s}</Link>)}
        </div>
      )}

      {q && (
        <ul className="divide-y divide-slate-100 rounded-2xl border bg-card">
          {hits.map((h) => {
            const mineId = mineBySiren.get(h.siren);
            return (
              <li key={h.siren} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                <Avatar name={h.name} size="sm" />
                <div className="min-w-[14rem] flex-1">
                  <p className="text-sm font-semibold">{h.member?.name ?? h.name}</p>
                  <p className="text-xs text-slate-500">
                    {h.legalForm} · SIREN {h.siren.replace(/(\d{3})(\d{3})(\d{3})/, "$1 $2 $3")} · {[h.postalCode, h.city].filter(Boolean).join(" ") || "—"} · {h.activity}
                    {h.sizeCategory && ` · ${h.sizeCategory}`}
                  </p>
                </div>
                {h.member ? (
                  <>
                    <LevelBadge level={h.member.level} />
                    {h.member.slug && <Link href={`/reseau/entreprises/${h.member.slug}`} className="text-xs font-medium text-brand-700 hover:underline">Voir la page</Link>}
                  </>
                ) : (
                  <Badge tone="slate">Non revendiquée</Badge>
                )}
                {mineId ? (
                  <Link href={`/partenaires?id=${mineId}`} className="text-xs font-medium text-slate-600 hover:underline">Dans mes partenaires</Link>
                ) : canAdd ? (
                  <form action={addFromDirectory} className="flex items-center gap-1">
                    <input type="hidden" name="siren" value={h.siren} />
                    <select name="kind" aria-label="Type de partenaire" className="rounded-full border border-slate-200 bg-white px-2 py-1 text-xs">
                      <option value="supplier">Fournisseur</option>
                      <option value="customer">Client</option>
                    </select>
                    <button className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium text-brand-700 ring-1 ring-brand-200 hover:bg-brand-50">
                      <Plus className="h-3 w-3" /> Ajouter
                    </button>
                  </form>
                ) : null}
              </li>
            );
          })}
          {!hits.length && (
            <li className="flex flex-col items-center px-6 py-10 text-center text-sm text-slate-500">
              <Building2 className="mb-2 h-8 w-8 text-slate-300" />
              Aucune entreprise trouvée pour « {q} ». L&apos;annuaire de démonstration ne contient qu&apos;un échantillon de la base Sirene.
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
