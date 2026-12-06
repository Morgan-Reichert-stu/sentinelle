import type { Metadata } from "next";
import { AlertTriangle, CheckCircle2, Database, Flag, HelpCircle, Scale, Search, ShieldX } from "lucide-react";
import { getSession } from "@/core/auth/session";
import { CATEGORY_LABEL, KIND_LABEL, detectKind } from "@/core/protection/threats";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { smartTime } from "@/lib/format";
import { Badge, Section, cn } from "@/components/ui";
import { ActionForm } from "@/components/network/action-form";
import { disputeThreat, reportThreat } from "./actions";

export const metadata: Metadata = { title: "Base de menaces" };

const field = "h-10 w-full rounded-xl border border-input bg-white px-3 text-sm";

/**
 * BASE DE MENACES — consultation d'un identifiant (domaine, mail, IBAN,
 * téléphone, lien). Statuts gradués ; jamais de liste publique en clair ;
 * on ne révèle jamais QUI a signalé ; procédure de contestation.
 */
export default async function ThreatsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const session = await getSession();
  const supabase = await createClient();
  const detected = q ? detectKind(q) : null;

  let result: {
    status: string;
    fraud_reports: number;
    legit_reports: number;
    source: string;
    category: string | null;
    label: string | null;
    first_seen: string;
    last_seen: string;
    entry_id: string;
  } | null = null;
  let disputed = false;
  if (detected) {
    const { data } = await supabase.rpc("lookup_identifier", { kind: detected.kind, raw: detected.value });
    result = data?.[0] ?? null;
    if (result) {
      const { count } = await createAdminClient().from("reputation_disputes").select("*", { count: "exact", head: true }).eq("entry_id", result.entry_id).eq("status", "open");
      disputed = (count ?? 0) > 0;
    }
  }

  const [{ data: stats }, { data: mine }, { data: partners }] = await Promise.all([
    supabase.rpc("threat_stats"),
    supabase.from("reputation_reports").select("entry_id, verdict, created_at").eq("organization_id", session.organization.id).order("created_at", { ascending: false }).limit(6),
    // Partenaires proposés pour l'alerte de quartier (« au nom de qui circule cette fraude ? »)
    supabase.from("counterparties").select("id, name").eq("organization_id", session.organization.id).order("name").limit(300),
  ]);
  const count = (status: string) => (stats ?? []).filter((s) => s.status === status).reduce((n, s) => n + Number(s.n), 0);
  const { data: mineEntries } = mine?.length
    ? await createAdminClient().from("reputation_entries").select("id, kind, category, status").in("id", mine.map((m) => m.entry_id))
    : { data: [] as { id: string; kind: string; category: string | null; status: string }[] };

  const verdict = !result
    ? { tone: "slate" as const, icon: HelpCircle, title: "Aucun signalement", text: "Cet identifiant n'est pas connu de la base. Cela ne garantit pas qu'il est sûr : en cas de doute, vérifiez par un canal déjà connu." }
    : result.status === "blacklisted"
      ? { tone: "red" as const, icon: ShieldX, title: "Fraude confirmée", text: result.source === "threat_feed" ? "Inscrit par une source publique de menaces." : `Signalé par ${result.fraud_reports} entreprises indépendantes du réseau.` }
      : result.status === "greenlisted"
        ? { tone: "green" as const, icon: CheckCircle2, title: "Plutôt fiable", text: `Confirmé comme légitime par ${result.legit_reports} entreprises, sans aucun signalement de fraude.` }
        : result.fraud_reports > 0
          ? { tone: "amber" as const, icon: AlertTriangle, title: "Signalé (non confirmé)", text: `Signalé par ${result.fraud_reports} entreprise. Il sera « confirmé » si une autre entreprise indépendante le signale.` }
          : { tone: "slate" as const, icon: HelpCircle, title: "Connu, sans signalement", text: "Cet identifiant a déjà été vu, sans signalement de fraude." };
  const VIcon = verdict.icon;
  const toneBox = { red: "border-red-200 bg-red-50 text-red-900", amber: "border-amber-200 bg-amber-50 text-amber-900", green: "border-emerald-200 bg-emerald-50 text-emerald-900", slate: "border bg-surface-2/60 text-foreground" }[verdict.tone];

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
      <div className="space-y-6">
        <form className="flex gap-2" role="search">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
            <input
              name="q"
              defaultValue={q ?? ""}
              placeholder="Domaine, adresse mail, IBAN, numéro de téléphone ou lien…"
              className="h-12 w-full rounded-full border border-input bg-white pl-12 pr-4 text-[15px] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
            />
          </div>
          <button className="h-12 rounded-full bg-brand-600 px-6 text-sm font-medium text-white hover:bg-brand-700">Vérifier</button>
        </form>

        {q && !detected && <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">Format non reconnu. Essayez un domaine (exemple.fr), une adresse mail, un IBAN, un numéro ou un lien.</p>}

        {detected && (
          <section className={cn("rounded-2xl border p-5", toneBox)}>
            <div className="flex flex-wrap items-start gap-3">
              <VIcon className="mt-0.5 size-6 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium uppercase tracking-wide opacity-70">{KIND_LABEL[detected.kind]}</p>
                <p className="break-all font-mono text-sm">{detected.value}</p>
                <p className="mt-2 text-lg font-semibold">{verdict.title}</p>
                <p className="text-sm opacity-90">{verdict.text}</p>
              </div>
              <div className="flex flex-col items-end gap-1.5">
                {result?.category && <Badge tone={verdict.tone}>{CATEGORY_LABEL[result.category]}</Badge>}
                {disputed && <Badge tone="violet"><Scale className="size-3" /> Contestée, en examen</Badge>}
              </div>
            </div>
            {result && (
              <dl className="mt-4 grid gap-3 rounded-xl bg-white/70 p-4 text-sm text-foreground sm:grid-cols-4">
                <div><dt className="text-xs text-muted-foreground">Signalements</dt><dd className="font-semibold">{result.fraud_reports}</dd></div>
                <div><dt className="text-xs text-muted-foreground">Confirmé légitime</dt><dd className="font-semibold">{result.legit_reports}</dd></div>
                <div><dt className="text-xs text-muted-foreground">Vu pour la 1re fois</dt><dd className="font-semibold">{smartTime(result.first_seen)}</dd></div>
                <div><dt className="text-xs text-muted-foreground">Source</dt><dd className="font-semibold">{result.source === "threat_feed" ? "Source publique" : "Réseau Sentinelle"}</dd></div>
                {result.label && <div className="sm:col-span-4"><dt className="text-xs text-muted-foreground">Contexte</dt><dd>{result.label}</dd></div>}
              </dl>
            )}

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <details className="rounded-xl bg-white p-4 text-foreground">
                <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold"><Flag className="size-4 text-red-600" /> Signaler une fraude</summary>
                <ActionForm action={reportThreat} submit="Signaler" submitClassName="bg-red-600 hover:bg-red-700" hidden={{ value: detected.value }} className="mt-3">
                  <select name="category" className={field} defaultValue="fake_rib">
                    {Object.entries(CATEGORY_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                  {["iban", "domain", "email"].includes(detected.kind) && (
                    <>
                      <label htmlFor="report-cp" className="block text-xs font-medium text-slate-700">Au nom de quel partenaire ? (facultatif)</label>
                      <select id="report-cp" name="counterpartyId" className={field} defaultValue="">
                        <option value="">Aucun partenaire en particulier</option>
                        {(partners ?? []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                      </select>
                      <p className="text-xs text-muted-foreground">Les autres entreprises du réseau qui travaillent avec ce partenaire seront prévenues tout de suite (alerte réseau).</p>
                    </>
                  )}
                  <p className="text-xs text-muted-foreground">Votre entreprise reste anonyme pour les autres membres. Une entreprise = une voix.</p>
                </ActionForm>
              </details>
              {result && (
                <details className="rounded-xl bg-white p-4 text-foreground">
                  <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold"><Scale className="size-4 text-violet-600" /> Contester cette inscription</summary>
                  <ActionForm action={disputeThreat} submit="Envoyer la contestation" hidden={{ entryId: result.entry_id }} className="mt-3">
                    <input name="name" required placeholder="Votre nom" defaultValue={session.member.fullName} className={field} />
                    <input name="email" type="email" required placeholder="Email de contact" defaultValue={session.email} className={field} />
                    <textarea name="reason" required minLength={10} rows={3} placeholder="Pourquoi cette inscription est-elle erronée ? (ex. c'est notre IBAN officiel)" className="w-full rounded-xl border border-input bg-white px-3 py-2 text-sm" />
                  </ActionForm>
                </details>
              )}
            </div>
          </section>
        )}

        <Section title="Vos derniers signalements" icon={<Flag />} description="Ce que votre entreprise a signalé au réseau (identifiants jamais affichés en clair).">
          <ul className="divide-y">
            {(mine ?? []).map((m) => {
              const e = (mineEntries ?? []).find((x) => x.id === m.entry_id);
              return (
                <li key={m.entry_id} className="flex items-center gap-3 py-2.5 text-sm">
                  <Badge tone={m.verdict === "fraud" ? "red" : "green"}>{m.verdict === "fraud" ? "Fraude" : "Légitime"}</Badge>
                  <span className="flex-1">{e ? `${KIND_LABEL[e.kind as keyof typeof KIND_LABEL]}${e.category ? ` · ${CATEGORY_LABEL[e.category]}` : ""}` : "Identifiant"}</span>
                  {e && <Badge tone={e.status === "blacklisted" ? "red" : "amber"}>{e.status === "blacklisted" ? "Confirmé" : "Signalé"}</Badge>}
                  <span className="text-xs text-muted-foreground">{smartTime(m.created_at)}</span>
                </li>
              );
            })}
            {!mine?.length && <li className="py-2 text-sm text-muted-foreground">Aucun signalement pour l&apos;instant.</li>}
          </ul>
        </Section>
      </div>

      <aside className="space-y-4">
        <Section title="La base en chiffres" icon={<Database />}>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-red-50 p-3"><dt className="text-xs text-red-700">Fraudes confirmées</dt><dd className="text-2xl font-semibold text-red-700">{count("blacklisted")}</dd></div>
            <div className="rounded-xl bg-amber-50 p-3"><dt className="text-xs text-amber-800">Signalés</dt><dd className="text-2xl font-semibold text-amber-800">{count("suspect")}</dd></div>
          </dl>
        </Section>
        <Section title="Comment lire un résultat" icon={<Scale />}>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><b className="text-red-700">Fraude confirmée</b> : au moins 2 entreprises indépendantes, ou une source publique officielle.</li>
            <li><b className="text-amber-800">Signalé</b> : 1 signalement, en attente de confirmation.</li>
            <li><b className="text-foreground">Aucun signalement</b> : inconnu, ce qui ne veut pas dire sûr.</li>
            <li>Toute inscription peut être <b className="text-violet-700">contestée</b> : examen sous 72 h, retrait si erreur.</li>
          </ul>
        </Section>
      </aside>
    </div>
  );
}
