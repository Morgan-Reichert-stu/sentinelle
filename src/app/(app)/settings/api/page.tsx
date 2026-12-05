import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Ban, Braces, Cable, KeyRound, Webhook } from "lucide-react";
import { getSession } from "@/core/auth/session";
import { can } from "@/core/auth/permissions";
import { CONNECTORS } from "@/core/integrations/registry";
import { createClient } from "@/lib/supabase/server";
import { smartTime } from "@/lib/format";
import { Badge, PageHeader } from "@/components/ui";
import { KeyForm } from "./key-form";
import { revokeApiKey } from "./actions";

export const metadata: Metadata = { title: "API et intégrations" };

const BASE = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

const EXAMPLES = [
  {
    title: "Un CRM signale un changement d'IBAN (format du CRM)",
    method: "POST",
    path: "/api/v1/webhooks/demo-crm",
    body: `{
  "event": "company.payment_details_updated",
  "company": { "id": "crm-4815", "legal_name": "Transports Rapides du Rhône", "siren": "812456788" },
  "payment_details": { "iban": "LT12 1000 0111 0100 1000", "bank": "Banque en ligne (LT)" }
}`,
  },
  {
    title: "N'importe quel outil envoie un événement (format Sentinelle)",
    method: "POST",
    path: "/api/v1/events",
    body: `{
  "source": "mon-erp",
  "record": {
    "kind": "payment",
    "counterparty": { "name": "CloudNet Solutions", "siren": "833123458" },
    "iban": "FR76…",
    "amount": 1180,
    "label": "Abonnement janvier"
  }
}`,
  },
  {
    title: "Vérifier un IBAN avant de payer (réponse instantanée)",
    method: "POST",
    path: "/api/v1/checks",
    body: `{ "iban": "LT12 1000 0111 0100 1000", "counterparty": { "siren": "812456788" } }`,
  },
];

/** Réglages > API et intégrations : clés, connecteurs actifs, documentation. */
export default async function ApiSettingsPage() {
  const session = await getSession();
  const supabase = await createClient();
  const manage = can(session.member.role, "settings.manage");
  const [{ data: keys }, { data: integrations }, { data: refs }] = await Promise.all([
    supabase.from("api_keys").select("id, name, prefix, created_at, last_used_at, revoked_at").eq("organization_id", session.organization.id).order("created_at", { ascending: false }),
    supabase.from("integrations").select("provider, status, last_sync_at").eq("organization_id", session.organization.id),
    supabase.from("external_refs").select("provider").eq("organization_id", session.organization.id),
  ]);
  const refCount = (p: string) => (refs ?? []).filter((r) => r.provider === p).length;

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-6 py-6 xl:px-8">
      <Link href="/settings" className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-slate-600 hover:bg-surface-2">
        <ArrowLeft className="h-4 w-4" /> Réglages
      </Link>
      <PageHeader title="API et intégrations" description="Branchez Sentinelle sur n'importe quel CRM, ERP ou logiciel : il vous envoie ses événements, Sentinelle les analyse." />

      <section className="rounded-3xl border border-slate-200 p-5">
        <h2 className="mb-1 flex items-center gap-2 font-semibold"><KeyRound className="h-4 w-4 text-slate-400" /> Clés d&apos;API</h2>
        <p className="mb-4 text-sm text-slate-500">Une clé par outil connecté. Seule son empreinte est conservée : en cas de perte, révoquez-la et créez-en une autre.</p>
        {manage ? <KeyForm /> : <p className="text-sm text-slate-500">Seuls les administrateurs peuvent gérer les clés.</p>}
        <ul className="mt-4 divide-y divide-slate-100">
          {(keys ?? []).map((k) => (
            <li key={k.id} className="flex flex-wrap items-center gap-3 py-2.5 text-sm">
              <span className="font-medium">{k.name}</span>
              <code className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs">{k.prefix}…</code>
              <span className="flex-1 text-xs text-slate-400">
                créée {smartTime(k.created_at)} · {k.last_used_at ? `utilisée ${smartTime(k.last_used_at)}` : "jamais utilisée"}
              </span>
              {k.revoked_at ? (
                <Badge tone="slate">Révoquée</Badge>
              ) : manage ? (
                <form action={revokeApiKey}>
                  <input type="hidden" name="id" value={k.id} />
                  <button className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium text-red-700 ring-1 ring-red-200 hover:bg-red-50"><Ban className="h-3 w-3" /> Révoquer</button>
                </form>
              ) : (
                <Badge tone="green">Active</Badge>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-3xl border border-slate-200 p-5">
        <h2 className="mb-3 flex items-center gap-2 font-semibold"><Cable className="h-4 w-4 text-slate-400" /> Outils connectés</h2>
        <ul className="space-y-2">
          {(integrations ?? []).map((i) => (
            <li key={i.provider} className="flex items-center gap-3 rounded-2xl bg-surface-2/60 px-4 py-3 text-sm">
              <span className="flex-1 font-medium">{CONNECTORS[i.provider]?.name ?? (i.provider === "api" ? "API Sentinelle" : i.provider)}</span>
              <span className="text-xs text-slate-500">{refCount(i.provider)} objet(s) relié(s) · dernière activité {i.last_sync_at ? smartTime(i.last_sync_at) : "—"}</span>
              <Badge tone={i.status === "active" ? "green" : "amber"}>{i.status === "active" ? "Actif" : i.status}</Badge>
            </li>
          ))}
          {!integrations?.length && <li className="text-sm text-slate-500">Aucun outil n&apos;a encore envoyé de données.</li>}
        </ul>
        <p className="mt-3 text-xs text-slate-500">Connecteurs disponibles : {Object.values(CONNECTORS).map((c) => c.name).join(", ")}. Voir aussi <Link href="/connectors" className="text-brand-700 hover:underline">Connecteurs</Link>.</p>
      </section>

      <section className="rounded-3xl border border-slate-200 p-5">
        <h2 className="mb-1 flex items-center gap-2 font-semibold"><Braces className="h-4 w-4 text-slate-400" /> Documentation</h2>
        <p className="mb-4 text-sm text-slate-500">
          Authentification : en-tête <code className="rounded bg-slate-100 px-1.5 font-mono text-xs">Authorization: Bearer stl_live_…</code> · JSON · 60 requêtes par minute et par clé.
        </p>
        <div className="space-y-4">
          {EXAMPLES.map((e) => (
            <div key={e.path} className="overflow-hidden rounded-2xl ring-1 ring-slate-200">
              <p className="flex items-center gap-2 bg-slate-50 px-4 py-2 text-sm font-medium">
                <Webhook className="h-4 w-4 text-brand-600" /> {e.title}
              </p>
              <pre className="overflow-x-auto bg-slate-900 p-4 text-[12px] leading-relaxed text-slate-100">
{`curl -X ${e.method} ${BASE}${e.path} \\
  -H "Authorization: Bearer $SENTINELLE_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '${e.body}'`}
              </pre>
            </div>
          ))}
        </div>
        <p className="mt-4 text-xs text-slate-500">
          Réponses : <code className="font-mono">201</code> créé et analysé en arrière-plan · <code className="font-mono">200</code> déjà reçu (idempotent) · <code className="font-mono">400</code> requête invalide · <code className="font-mono">401</code>/<code className="font-mono">403</code> clé ou portée · <code className="font-mono">429</code> limite atteinte.
        </p>
      </section>
    </div>
  );
}
