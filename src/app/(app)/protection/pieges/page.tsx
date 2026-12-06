import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { AtSign, Fingerprint, Landmark, Link2, Siren } from "lucide-react";
import { can } from "@/core/auth/permissions";
import { getSession } from "@/core/auth/session";
import { env } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { smartTime } from "@/lib/format";
import { Badge, Section } from "@/components/ui";
import { simulateTrap, toggleTrap } from "./actions";
import { TrapForm } from "./trap-form";

export const metadata: Metadata = { title: "Pièges" };

const KIND = {
  email: { icon: AtSign, label: "Adresse piège", hint: "Publiez-la là où seuls des robots la trouvent (code de votre site, annuaires). Créez-la comme alias dans votre messagerie : tout mail reçu dessus est hostile." },
  link: { icon: Link2, label: "Lien piège", hint: "Collez-le dans un document leurre (« Codes banque.docx », dossier partagé). S'il est ouvert, quelqu'un lit vos documents." },
  iban: { icon: Landmark, label: "IBAN leurre", hint: "Mettez-le dans un faux RIB rangé avec vos vrais documents. S'il réapparaît dans un mail ou une facture, ce document a fuité." },
} as const;
const SOURCE: Record<string, string> = { email: "mail", invoice: "facture", payment: "virement", bank_account: "nouvel IBAN", link: "ouverture du lien" };

/** Pièges passifs : ils n'engagent jamais l'attaquant, ils préviennent seulement l'entreprise. */
export default async function TrapsPage() {
  const session = await getSession();
  const supabase = await createClient();
  const org = session.organization.id;
  const [{ data: traps }, { data: hits }] = await Promise.all([
    supabase.from("honeypots").select("*").eq("organization_id", org).order("created_at", { ascending: false }),
    supabase.from("honeypot_hits").select("id, honeypot_id, occurred_at, source, alert_id, details").eq("organization_id", org).order("occurred_at", { ascending: false }).limit(20),
  ]);
  const manage = can(session.member.role, "settings.manage");
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
  const byId = new Map((traps ?? []).map((t) => [t.id, t]));

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
      <div className="space-y-6">
        <Section title="Vos pièges" description="Des adresses, liens et IBAN que personne de légitime n'utilise. S'ils servent, c'est une attaque ou une fuite : Sentinelle vous alerte, sans jamais répondre à l'attaquant." icon={<Fingerprint className="h-4 w-4" />}>
          {traps?.length ? (
            <ul data-traps className="divide-y divide-slate-100">
              {traps.map((t) => {
                const K = KIND[t.kind as keyof typeof KIND];
                const shown = t.kind === "link" ? `${origin}/t/${t.value}` : t.kind === "iban" ? t.value.replace(/(.{4})/g, "$1 ").trim() : t.value;
                return (
                  <li key={t.id} className="flex flex-wrap items-start gap-3 py-3">
                    <span className="rounded-xl bg-brand-50 p-2 text-brand-700"><K.icon className="h-4 w-4" /></span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-slate-900">{K.label} · {t.label} {!t.is_active && <Badge tone="slate">Désactivé</Badge>} {t.simulated && <Badge tone="amber">Fictif (démo)</Badge>}</p>
                      <p className="mt-0.5 break-all font-mono text-xs text-slate-600">{shown}</p>
                      <p className="mt-1 text-xs text-slate-500">{t.hits ? `${t.hits} déclenchement(s), dernier ${smartTime(t.last_hit_at!)}` : "Jamais déclenché"}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {env.DEMO_MODE && t.is_active && t.kind !== "link" && (
                        <form action={simulateTrap}><input type="hidden" name="id" value={t.id} /><button className="rounded-xl px-3 py-1.5 text-xs font-medium text-amber-800 ring-1 ring-amber-200 hover:bg-amber-50">Simuler une attaque</button></form>
                      )}
                      {t.kind === "link" && t.is_active && <a href={`/t/${t.value}`} target="_blank" rel="noreferrer" className="rounded-xl px-3 py-1.5 text-xs font-medium text-amber-800 ring-1 ring-amber-200 hover:bg-amber-50">Tester le lien</a>}
                      {manage && (
                        <form action={toggleTrap}><input type="hidden" name="id" value={t.id} /><input type="hidden" name="active" value={String(!t.is_active)} /><button className="rounded-xl px-3 py-1.5 text-xs font-medium text-slate-600 ring-1 ring-slate-200 hover:bg-surface-2">{t.is_active ? "Désactiver" : "Réactiver"}</button></form>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-sm text-slate-500">Aucun piège pour l&apos;instant.</p>
          )}
        </Section>

        <Section title="Derniers déclenchements" description="Chaque déclenchement crée une alerte dans « À traiter », envoyée aux bonnes personnes." icon={<Siren className="h-4 w-4" />}>
          {hits?.length ? (
            <ul data-trap-hits className="divide-y divide-slate-100 text-sm">
              {hits.map((x) => {
                const t = byId.get(x.honeypot_id);
                const d = (x.details ?? {}) as { sender_domain?: string; browser?: string };
                return (
                  <li key={x.id} className="flex flex-wrap items-center gap-2 py-2.5">
                    <Badge tone="red">{SOURCE[x.source] ?? x.source}</Badge>
                    <span className="flex-1 text-slate-700">{t ? `${KIND[t.kind as keyof typeof KIND].label} « ${t.label} »` : "Piège supprimé"}{d.sender_domain ? ` — expéditeur @${d.sender_domain}` : ""}</span>
                    <span className="text-xs text-slate-500">{smartTime(x.occurred_at)}</span>
                    {x.alert_id && <Link href={`/a-traiter?id=${x.alert_id}`} className="text-xs font-medium text-brand-700 hover:underline">Voir l&apos;alerte</Link>}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-sm text-slate-500">Aucun déclenchement.</p>
          )}
        </Section>
      </div>

      <aside className="space-y-4">
        {manage && <TrapForm domain={session.organization.emailDomains[0] ?? null} demo={env.DEMO_MODE} />}
        <div className="rounded-3xl bg-surface-2/70 p-5 text-sm text-slate-600">
          <p className="font-semibold text-slate-800">Règles de nos pièges</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Passifs : Sentinelle ne répond jamais à l&apos;attaquant et ne lui envoie rien.</li>
            <li>Un lien piège affiche toujours la même page neutre : l&apos;attaquant ne sait pas qu&apos;il a été repéré.</li>
            <li>Aucune adresse IP n&apos;est conservée en clair.</li>
            {Object.values(KIND).map((k) => <li key={k.label}><strong>{k.label}</strong> : {k.hint}</li>)}
          </ul>
        </div>
      </aside>
    </div>
  );
}
