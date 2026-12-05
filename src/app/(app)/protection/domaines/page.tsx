import type { Metadata } from "next";
import { Ban, Globe, Megaphone, Radar, ShieldCheck } from "lucide-react";
import { getSession } from "@/core/auth/session";
import { can } from "@/core/auth/permissions";
import { createClient } from "@/lib/supabase/server";
import { smartTime } from "@/lib/format";
import { Badge, Section } from "@/components/ui";
import { ActionForm } from "@/components/network/action-form";
import { handleLookalike, scanDomains } from "../actions";

export const metadata: Metadata = { title: "Domaines surveillés" };

const SOURCE: Record<string, string> = { dns: "Domaine enregistré (DNS)", ct_log: "Certificat émis", email: "Vu dans un mail reçu", demo: "Enregistrement récent (simulé)" };

/** Domaines qui imitent les nôtres : détectés, puis signalés, annoncés aux partenaires ou ignorés. */
export default async function DomainsPage() {
  const session = await getSession();
  const supabase = await createClient();
  const [{ data: org }, { data: hits }] = await Promise.all([
    supabase.from("organizations").select("email_domains").eq("id", session.organization.id).single(),
    supabase.from("domain_watch").select("*").eq("organization_id", session.organization.id).order("first_seen", { ascending: false }),
  ]);
  const manage = can(session.member.role, "network.manage");
  const open = (hits ?? []).filter((h) => h.status === "open");
  const closed = (hits ?? []).filter((h) => h.status !== "open");

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
      <div className="space-y-6">
        <Section
          title={`Domaines qui imitent le vôtre (${open.length})`}
          icon={<Radar />}
          description="Les fraudeurs enregistrent des variantes de votre domaine pour se faire passer pour vous. Prévenez vos partenaires avant qu'ils ne s'en servent."
        >
          <ul className="space-y-3">
            {open.map((h) => (
              <li key={h.id} className="rounded-xl border border-amber-200 bg-amber-50/50 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[15px] font-semibold text-foreground">{h.lookalike_domain}</span>
                  <Badge tone="amber">{h.technique}</Badge>
                  <span className="ml-auto text-xs text-muted-foreground">{SOURCE[h.source]} · {smartTime(h.first_seen)}</span>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">Imite <span className="font-mono">{h.watched_domain}</span>{h.clients_warned && " · partenaires prévenus"}</p>
                {manage && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {!h.clients_warned && (
                      <form action={handleLookalike}>
                        <input type="hidden" name="id" value={h.id} /><input type="hidden" name="action" value="warn" /><input type="hidden" name="returnTo" value="/protection/domaines" />
                        <button className="inline-flex items-center gap-1.5 rounded-full bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"><Megaphone className="size-4" /> Prévenir mes partenaires</button>
                      </form>
                    )}
                    <form action={handleLookalike}>
                      <input type="hidden" name="id" value={h.id} /><input type="hidden" name="action" value="report" /><input type="hidden" name="returnTo" value="/protection/domaines" />
                      <button className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium text-red-700 ring-1 ring-red-200 hover:bg-red-50"><Ban className="size-4" /> Signaler à la base de menaces</button>
                    </form>
                    <form action={handleLookalike}>
                      <input type="hidden" name="id" value={h.id} /><input type="hidden" name="action" value="dismiss" /><input type="hidden" name="returnTo" value="/protection/domaines" />
                      <button className="rounded-full px-4 py-2 text-sm text-muted-foreground hover:bg-surface-2">C&apos;est à nous / ignorer</button>
                    </form>
                  </div>
                )}
              </li>
            ))}
            {!open.length && (
              <li className="flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-5 text-sm text-emerald-800">
                <ShieldCheck className="size-5" /> Aucun domaine sosie actif détecté.
              </li>
            )}
          </ul>
        </Section>

        {closed.length > 0 && (
          <Section title="Déjà traités" icon={<Globe />}>
            <ul className="divide-y">
              {closed.map((h) => (
                <li key={h.id} className="flex items-center gap-3 py-2 text-sm">
                  <span className="flex-1 font-mono">{h.lookalike_domain}</span>
                  <Badge tone={h.status === "reported" ? "red" : "slate"}>{h.status === "reported" ? "Signalé" : "Ignoré"}</Badge>
                  <span className="text-xs text-muted-foreground">{h.resolved_at ? smartTime(h.resolved_at) : ""}</span>
                </li>
              ))}
            </ul>
          </Section>
        )}
      </div>

      <aside className="space-y-4">
        <Section title="Domaines surveillés" icon={<Radar />}>
          <ul className="mb-4 space-y-1.5">
            {(org?.email_domains ?? []).map((d) => (
              <li key={d} className="flex items-center gap-2 font-mono text-sm"><ShieldCheck className="size-4 text-emerald-600" /> {d}</li>
            ))}
          </ul>
          {manage && <ActionForm action={scanDomains} submit="Lancer une analyse maintenant" className="space-y-2" />}
          <p className="mt-3 text-xs text-muted-foreground">
            Sentinelle teste les variantes qu&apos;un fraudeur utiliserait : lettre oubliée, doublée ou inversée, caractère trompeur, autre extension, mot ajouté.
            En production : registres DNS et journaux de certificats, en continu. En démo, la détection est simulée.
          </p>
        </Section>
      </aside>
    </div>
  );
}
