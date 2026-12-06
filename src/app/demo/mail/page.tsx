import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, Archive, Inbox, MailOpen, Paperclip, PenSquare, Reply, ShieldAlert, ShieldCheck, Star, Trash2 } from "lucide-react";
import { getSession } from "@/core/auth/session";
import { isSentinelleOn } from "@/core/demo/mode";
import { latestInvestigations } from "@/core/security/investigations";
import { createClient } from "@/lib/supabase/server";
import { dateTime, isRecent, smartTime } from "@/lib/format";
import { Avatar, cn } from "@/components/ui";
import { RiskChip, type Level } from "@/components/security/risk";
import { InvestigationPanel, type InvestigationView } from "@/components/security/investigation-panel";
import { LiveInvestigation } from "@/components/security/live-investigation";
import { PartnerVerification } from "@/components/network/partner-verification";
import { SimulateMenu } from "./simulate-menu";
import { ForwardToSentinelle } from "./forward-button";

const VERIFY_ADDRESS = "verifier@sentinelle.test";

export const metadata: Metadata = { title: "Messagerie" };

type Search = { id?: string; f?: string };

/**
 * MESSAGERIE TIERCE (démo) — une messagerie générique, telle que la PME
 * l'utilise déjà. Avec Sentinelle activé :
 *  - un bandeau d'avertissement est inséré en tête des mails suspects (côté serveur, comme via l'API de messagerie) ;
 *  - le complément Sentinelle affiche l'analyse dans un panneau latéral.
 */
export default async function MailPage({ searchParams }: { searchParams: Promise<Search> }) {
  const { id, f = "inbox" } = await searchParams;
  const session = await getSession();
  const supabase = await createClient();
  const on = await isSentinelleOn();

  const { data: all } = await supabase
    .from("emails")
    .select("id, from_name, from_address, subject, body_text, received_at, is_read")
    .eq("organization_id", session.organization.id)
    .eq("folder", "inbox")
    .order("received_at", { ascending: false });
  const emails = all ?? [];
  const investigations = on ? await latestInvestigations("email", emails.map((e) => e.id)) : new Map<string, InvestigationView>();
  const isFlagged = (eid: string) => ["medium", "high", "critical"].includes(investigations.get(eid)?.risk_level ?? "");

  const filters = [
    { id: "inbox", label: "Réception", icon: Inbox },
    { id: "unread", label: "Non lus", icon: MailOpen },
    ...(on ? [{ id: "flagged", label: "Suspects", icon: ShieldAlert }] : []),
  ] as const;
  const list = emails.filter((e) => (f === "unread" ? !e.is_read : f === "flagged" ? isFlagged(e.id) : true));
  const counts: Record<string, number> = {
    inbox: emails.length,
    unread: emails.filter((e) => !e.is_read).length,
    flagged: emails.filter((e) => isFlagged(e.id)).length,
  };

  let selected = null;
  if (id) {
    const { data } = await supabase.from("emails").select("*").eq("id", id).maybeSingle();
    selected = data;
    if (selected && !selected.is_read) await supabase.from("emails").update({ is_read: true }).eq("id", selected.id);
  }
  const inv = selected ? investigations.get(selected.id) : undefined;
  const suspicious = inv && ["medium", "high", "critical"].includes(inv.risk_level ?? "");
  const href = (params: Search) => `/demo/mail?${new URLSearchParams({ f, ...params } as Record<string, string>)}`;

  return (
    <div className="flex h-full">
      {/* Liste */}
      <section className={cn("flex w-full flex-col border-r border-slate-100 md:w-[320px] md:shrink-0 xl:w-[360px]", selected && "hidden md:flex")}>
        <div className="flex items-center gap-2 px-4 pb-2 pt-4">
          <button className="inline-flex items-center gap-2 rounded-2xl bg-brand-100 px-4 py-3 text-sm font-semibold text-brand-900 transition hover:shadow-soft">
            <PenSquare className="h-4 w-4" /> Nouveau
          </button>
          <SimulateMenu />
        </div>
        <nav className="flex gap-0.5 overflow-x-auto border-b border-slate-100 px-2">
          {filters.map(({ id: fid, label, icon: Icon }) => (
            <Link
              key={fid}
              href={`/demo/mail?f=${fid}`}
              className={cn(
                "flex items-center gap-1.5 whitespace-nowrap border-b-[3px] px-2 py-2.5 text-[13px] font-medium transition",
                f === fid ? "border-brand-600 text-brand-700" : "border-transparent text-slate-500 hover:bg-surface-2",
              )}
            >
              <Icon className="h-4 w-4" />
              {label}
              <span className={cn("rounded-full px-1.5 text-xs", fid === "flagged" && counts.flagged ? "bg-red-100 text-red-700" : "bg-surface-2")}>{counts[fid]}</span>
            </Link>
          ))}
        </nav>
        <ul className="flex-1 overflow-y-auto">
          {list.map((e) => {
            const i = investigations.get(e.id);
            const active = e.id === selected?.id;
            return (
              <li key={e.id}>
                <Link
                  href={href({ id: e.id })}
                  className={cn(
                    "flex gap-3 border-b border-slate-100 px-4 py-3 transition",
                    active ? "bg-select" : e.is_read ? "bg-white hover:bg-surface-2" : "bg-brand-50/40 hover:bg-surface-2",
                  )}
                >
                  <Avatar name={e.from_name ?? e.from_address} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2">
                      <p className={cn("flex-1 truncate text-sm", !e.is_read ? "font-bold text-slate-900" : "text-slate-700")}>{e.from_name ?? e.from_address}</p>
                      <span className={cn("shrink-0 text-xs", !e.is_read ? "font-bold text-slate-900" : "text-slate-500")}>{smartTime(e.received_at)}</span>
                    </div>
                    <p className={cn("truncate text-[13px]", !e.is_read ? "font-semibold text-slate-900" : "text-slate-700")}>{e.subject}</p>
                    <p className="truncate text-[13px] text-slate-500">{e.body_text.replace(/\s+/g, " ")}</p>
                    {i?.risk_level && <div className="mt-1.5"><RiskChip level={i.risk_level as Level} score={i.risk_score} /></div>}
                  </div>
                </Link>
              </li>
            );
          })}
          {!list.length && <li className="px-6 py-16 text-center text-sm text-slate-500">Aucun message ici. 🎉</li>}
        </ul>
      </section>

      {/* Lecture */}
      <section className={cn("min-w-0 flex-1 overflow-y-auto", !selected && "hidden md:block")}>
        {selected ? (
          <article className="px-6 py-5 xl:px-8">
            <div className="mb-5 flex items-center gap-1 text-slate-500">
              <Link href={`/demo/mail?f=${f}`} className="mr-2 rounded-full px-3 py-1.5 text-sm hover:bg-surface-2 md:hidden">← Retour</Link>
              {[Archive, Trash2, MailOpen, Star].map((Icon, k) => (
                <button key={k} className="rounded-full p-2 hover:bg-surface-2"><Icon className="h-[18px] w-[18px]" /></button>
              ))}
            </div>

            {/* Bandeau inséré dans le mail par Sentinelle (côté serveur) */}
            {on && suspicious && (
              <div className="mb-5 flex items-start gap-3 rounded-lg border-l-4 border-red-500 bg-red-50 px-4 py-3 text-sm text-red-900">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <p>
                  <span className="font-semibold">[Sentinelle] Attention : ce message présente des signes de fraude.</span>{" "}
                  N&apos;effectuez aucun paiement et ne modifiez aucune coordonnée bancaire avant vérification.
                </p>
              </div>
            )}

            <h1 className="mb-5 text-2xl font-semibold text-slate-900">{selected.subject}</h1>
            <div className="flex items-start gap-3">
              <Avatar name={selected.from_name ?? selected.from_address} size="lg" />
              <div className="min-w-0 flex-1">
                <p className="text-sm">
                  <span className="font-semibold text-slate-900">{selected.from_name}</span>{" "}
                  <span className="text-slate-500">&lt;{selected.from_address}&gt;</span>
                </p>
                <p className="text-xs text-slate-500">
                  à {selected.to_addresses.join(", ")}
                  {selected.reply_to && <> · répondre à {selected.reply_to}</>}
                </p>
              </div>
              <span className="text-xs text-slate-500">{dateTime(selected.received_at)}</span>
            </div>
            <div className="mt-6 whitespace-pre-line pl-14 text-[15px] leading-relaxed text-slate-800">{selected.body_text}</div>
            <div className="mt-8 flex flex-wrap gap-2 pl-14">
              <button className="inline-flex items-center gap-2 rounded-full px-5 py-2 text-sm font-medium text-slate-700 ring-1 ring-slate-300 hover:bg-surface-2">
                <Reply className="h-4 w-4" /> Répondre
              </button>
              <button className="inline-flex items-center gap-2 rounded-full px-5 py-2 text-sm font-medium text-slate-700 ring-1 ring-slate-300 hover:bg-surface-2">
                <Paperclip className="h-4 w-4" /> Transférer
              </button>
              {selected.from_address !== VERIFY_ADDRESS && <ForwardToSentinelle emailId={selected.id} />}
            </div>
            {selected.from_address !== VERIFY_ADDRESS && (
              <p className="mt-2 pl-14 text-xs text-slate-500">
                Un doute ? Transférez-le à <span className="font-medium text-slate-700">{VERIFY_ADDRESS}</span> : verdict en moins d&apos;une minute, sans rien installer.
              </p>
            )}
          </article>
        ) : (
          <div className="flex h-full flex-col items-center justify-center text-center text-slate-400">
            <Inbox className="mb-3 h-12 w-12" strokeWidth={1.2} />
            <p className="text-sm">Sélectionnez un message pour le lire</p>
          </div>
        )}
      </section>

      {/* Complément Sentinelle (panneau latéral) */}
      {on && selected && (
        <aside className="hidden w-[380px] shrink-0 flex-col border-l border-slate-200 bg-slate-50 lg:flex">
          <div className="flex items-center gap-2 border-b border-slate-200 bg-white px-4 py-3">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-500 text-white">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <div className="leading-tight">
              <p className="text-sm font-semibold">Sentinelle</p>
              <p className="text-xs text-slate-500">Complément de messagerie</p>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-3">
            {selected.from_address === VERIFY_ADDRESS ? (
              <p className="rounded-xl bg-white p-4 text-sm text-slate-500">Réponse de vérification envoyée par Sentinelle : expéditeur certifié, rien à analyser.</p>
            ) : inv ? (
              <InvestigationPanel inv={inv} returnTo={href({ id: selected.id })} compact>
                {inv.alert && <PartnerVerification alertId={inv.alert.id} returnTo={href({ id: selected.id })} />}
              </InvestigationPanel>
            ) : isRecent(selected.received_at, 10) ? (
              <LiveInvestigation entityType="email" entityId={selected.id} />
            ) : (
              <p className="rounded-xl bg-white p-4 text-sm text-slate-500">Message antérieur à l&apos;activation de Sentinelle : non analysé.</p>
            )}
          </div>
        </aside>
      )}
    </div>
  );
}
