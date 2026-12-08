import type { Metadata } from "next";
import { connection } from "next/server";
import { AlertTriangle, CheckCircle2, CircleHelp, Wrench } from "lucide-react";
import { SiteShell, PageHero } from "@/components/site/site-shell";
import { Section, SectionTitle, NextSteps } from "@/components/site/kit";
import { SimpleMarkdown } from "@/components/community/simple-markdown";
import { publicIncidents, type PublicIncident } from "@/core/community/status";
import { COMPONENT_LABELS, COMPONENTS, INCIDENT_IMPACT_SHORT, INCIDENT_STATUS_LABELS, type Component, type IncidentImpact } from "@/core/community/shared";

export const metadata: Metadata = {
  title: "État du service",
  description: "Sentinelle fonctionne-t-il en ce moment ? Incidents en cours, mises à jour de l'équipe et historique des 90 derniers jours.",
};

const fmt = (iso: string) => new Date(iso).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Paris" });
const day = (iso: string) => new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" });

function duration(from: string, to: string | null) {
  const min = Math.max(1, Math.round(((to ? new Date(to).getTime() : Date.now()) - new Date(from).getTime()) / 60_000));
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  return h < 48 ? `${h} h ${String(min % 60).padStart(2, "0")}` : `${Math.floor(h / 24)} j ${h % 24} h`;
}

const RANK: Record<IncidentImpact, number> = { minor: 1, major: 2, critical: 3 };
/** État d'un service : le plus grave des incidents en cours qui le touchent. Texte + icône, jamais la couleur seule. */
const COMPONENT_STATE: Record<0 | IncidentImpact, { label: string; cls: string; Icon: typeof CheckCircle2 }> = {
  0: { label: "Fonctionne", cls: "text-emerald-800", Icon: CheckCircle2 },
  minor: { label: "Perturbé", cls: "text-amber-800", Icon: AlertTriangle },
  major: { label: "Panne partielle", cls: "text-red-800", Icon: AlertTriangle },
  critical: { label: "Indisponible", cls: "text-red-800", Icon: AlertTriangle },
};

function Updates({ incident }: { incident: PublicIncident }) {
  if (!incident.updates.length) return null;
  return (
    <ol className="mt-4 space-y-4 border-l-2 border-slate-200 pl-4">
      {incident.updates.map((u, i) => (
        <li key={i}>
          <p className="text-sm">
            <span className="font-semibold text-slate-900">{INCIDENT_STATUS_LABELS[u.status]}</span>
            <span className="text-slate-500"> · <time dateTime={u.created_at}>{fmt(u.created_at)}</time></span>
          </p>
          <p className="mt-1 whitespace-pre-line leading-relaxed text-slate-700">{u.body}</p>
        </li>
      ))}
    </ol>
  );
}

export default async function StatusPage() {
  // Toujours à jour : rendu à chaque visite
  await connection();
  const incidents = await publicIncidents(90);
  const ongoing = (incidents ?? []).filter((i) => i.status !== "resolved");
  const past = (incidents ?? []).filter((i) => i.status === "resolved");
  const state = new Map<Component, IncidentImpact>();
  for (const i of ongoing)
    for (const c of i.components) {
      const cur = state.get(c);
      if (!cur || RANK[i.impact] > RANK[cur]) state.set(c, i.impact);
    }

  return (
    <SiteShell>
      <PageHero
        title="État du service"
        lead="Sentinelle fonctionne-t-il en ce moment ? Cette page est tenue à jour par l'équipe Sentinelle pendant chaque incident, puis garde l'historique des 90 derniers jours."
      />

      <Section tone="white" labelledBy="etat-actuel" narrow>
        <h2 id="etat-actuel" className="sr-only">État actuel</h2>
        {incidents === null ? (
          <div role="status" className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-6">
            <CircleHelp aria-hidden className="mt-0.5 h-7 w-7 shrink-0 text-slate-500" />
            <div>
              <p className="text-xl font-semibold text-slate-900">État momentanément indisponible</p>
              <p className="mt-1 text-slate-600">Nous n&apos;arrivons pas à lire l&apos;état du service. Réessayez dans quelques minutes. En cas de doute sur un virement, vérifiez par téléphone auprès d&apos;un contact connu.</p>
            </div>
          </div>
        ) : ongoing.length === 0 ? (
          <div role="status" className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
            <CheckCircle2 aria-hidden className="mt-0.5 h-7 w-7 shrink-0 text-emerald-700" />
            <div>
              <p className="text-xl font-semibold text-emerald-950">Tous les services fonctionnent</p>
              <p className="mt-1 text-emerald-900">Aucun incident en cours.</p>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div role="status" className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-6">
              <AlertTriangle aria-hidden className="mt-0.5 h-7 w-7 shrink-0 text-red-700" />
              <div>
                <p className="text-xl font-semibold text-red-950">{ongoing.length === 1 ? "Un incident en cours" : `${ongoing.length} incidents en cours`}</p>
                <p className="mt-1 text-red-900">En attendant, vérifiez par téléphone, auprès d&apos;un contact connu, toute demande de changement de coordonnées bancaires.</p>
              </div>
            </div>
            {ongoing.map((i) => (
              <article key={i.id} aria-labelledby={`inc-${i.id}`} className="rounded-2xl border border-slate-200 p-6">
                <h3 id={`inc-${i.id}`} className="text-lg font-semibold text-slate-900">{i.title}</h3>
                <p className="mt-1 text-sm text-slate-600">
                  Impact {INCIDENT_IMPACT_SHORT[i.impact].toLowerCase()} · {i.components.map((c) => COMPONENT_LABELS[c]?.label ?? c).join(", ")} · depuis le {fmt(i.started_at)} ({duration(i.started_at, null)})
                </p>
                <Updates incident={i} />
              </article>
            ))}
          </div>
        )}
      </Section>

      <Section tone="sky" labelledBy="services">
        <SectionTitle id="services" title="Les services" lead="Chaque partie de Sentinelle et son état en ce moment." />
        <ul className="mt-8 grid gap-3 md:grid-cols-2">
          {COMPONENTS.map((c) => {
            const s = incidents === null ? null : COMPONENT_STATE[state.get(c) ?? 0];
            return (
              <li key={c} className="flex items-start justify-between gap-4 rounded-xl border border-brand-100 bg-white p-4">
                <div>
                  <p className="font-semibold text-slate-900">{COMPONENT_LABELS[c].label}</p>
                  <p className="mt-0.5 text-sm text-slate-600">{COMPONENT_LABELS[c].hint}</p>
                </div>
                {s ? (
                  <p className={`inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold ${s.cls}`}>
                    <s.Icon aria-hidden className="h-4 w-4" /> {s.label}
                  </p>
                ) : (
                  <p className="shrink-0 text-sm text-slate-500">Inconnu</p>
                )}
              </li>
            );
          })}
        </ul>
      </Section>

      <Section tone="white" labelledBy="historique" narrow>
        <SectionTitle id="historique" title="Historique des 90 derniers jours" lead="Les incidents résolus, du plus récent au plus ancien, avec leur bilan quand il est publié." />
        {incidents === null ? (
          <p className="mt-8 text-slate-600">Historique momentanément indisponible.</p>
        ) : past.length === 0 ? (
          <p className="mt-8 flex items-center gap-2 text-slate-700"><Wrench aria-hidden className="h-5 w-5 text-slate-400" /> Aucun incident ces 90 derniers jours.</p>
        ) : (
          <ol className="mt-8 space-y-6">
            {past.map((i) => (
              <li key={i.id}>
                <article aria-labelledby={`past-${i.id}`} className="rounded-2xl border border-slate-200 p-6">
                  <p className="text-sm text-slate-500"><time dateTime={i.started_at}>{day(i.started_at)}</time></p>
                  <h3 id={`past-${i.id}`} className="mt-1 text-lg font-semibold text-slate-900">{i.title}</h3>
                  <p className="mt-1 text-sm text-slate-600">
                    Impact {INCIDENT_IMPACT_SHORT[i.impact].toLowerCase()} · {i.components.map((c) => COMPONENT_LABELS[c]?.label ?? c).join(", ")} · résolu en {duration(i.started_at, i.resolved_at)}
                  </p>
                  {i.postmortem && (
                    <div className="mt-4 rounded-xl bg-slate-50 p-4">
                      <p className="text-sm font-semibold text-slate-900">Bilan</p>
                      <SimpleMarkdown source={i.postmortem} className="mt-2 text-[15px] leading-relaxed text-slate-700" />
                    </div>
                  )}
                  <details className="mt-4">
                    <summary className="cursor-pointer text-sm font-medium text-brand-800 underline-offset-4 hover:underline">Voir les {i.updates.length} message(s) publiés pendant l&apos;incident</summary>
                    <Updates incident={i} />
                  </details>
                </article>
              </li>
            ))}
          </ol>
        )}
      </Section>

      <NextSteps
        items={[
          { href: "/guide", title: "Que faire si… ?", text: "Les bons réflexes face à une demande de changement de RIB ou un faux patron." },
          { href: "/securite", title: "Sécurité et données", text: "Comment vos comptes et vos données sont protégés." },
          { href: "/nouveautes", title: "Nouveautés", text: "Ce qui a changé récemment dans Sentinelle." },
        ]}
      />
    </SiteShell>
  );
}
