"use client";

import Link from "next/link";
import { MessageCircle, Send, Sparkles, X } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";
import { askAssistant, assistantHistory } from "./actions";
import { AgentActivity } from "@/components/agents/agent-activity";

type Msg = { id: string; role: "user" | "assistant"; body: string; links?: { label: string; href: string }[]; channel?: string };
const SUGGESTIONS = ["Qu'est-ce qui m'attend ?", "Notre score de résilience", "Comment inviter un fournisseur ?", "J'ai déjà fait le virement, que faire ?"];

/** Assistant de la console : bouton flottant + panneau de conversation. */
export function AssistantPanel() {
  const [view, setView] = useState<"chat" | "live">("chat");
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [pending, start] = useTransition();
  const loaded = useRef(false);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Rechargé à chaque ouverture : la conversation continue aussi sur WhatsApp
    if (!open) return;
    loaded.current = true;
    void assistantHistory().then((h) => setMessages(h.map((m) => ({ id: m.id, role: m.role as Msg["role"], body: m.body, channel: m.channel }))));
  }, [open]);
  useEffect(() => {
    // Corps entre accolades : scrollIntoView renvoie une promesse dans les navigateurs récents, et un effet ne doit renvoyer qu'une fonction
    void end.current?.scrollIntoView({ block: "end" });
  }, [messages, pending]);

  const send = (text: string) => {
    const q = text.trim();
    if (!q || pending) return;
    setInput("");
    setMessages((m) => [...m, { id: `u${Date.now()}`, role: "user", body: q }]);
    start(async () => {
      try {
        const a = await askAssistant(q);
        setMessages((m) => [...m, { id: `a${Date.now()}`, role: "assistant", body: a.text, links: a.links }]);
      } catch {
        setMessages((m) => [...m, { id: `e${Date.now()}`, role: "assistant", body: "Je n'ai pas pu répondre. Réessayez dans un instant." }]);
      }
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? "Fermer l'assistant" : "Ouvrir l'assistant Sentinelle"}
        data-assistant-toggle
        className="fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom))] right-4 z-40 grid h-14 w-14 place-items-center rounded-full bg-brand-600 text-white shadow-lg transition hover:bg-brand-700 lg:bottom-6 lg:right-6"
      >
        {open ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}
      </button>
      {open && (
        <section data-assistant role="dialog" aria-label="Assistant Sentinelle" className="fixed bottom-[calc(10rem+env(safe-area-inset-bottom))] right-4 z-40 flex h-[min(620px,74vh)] w-[min(420px,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl border bg-white shadow-2xl lg:bottom-24 lg:right-6">
          <header className="flex items-center gap-3 border-b px-4 py-3">
            <span className="rounded-xl bg-brand-50 p-2 text-brand-700"><Sparkles className="h-4 w-4" /></span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900">Assistant Sentinelle</p>
              <p className="truncate text-xs text-slate-500">{view === "chat" ? "La même conversation ici et sur WhatsApp." : "Vos agents, en ce moment."}</p>
            </div>
            <div className="ml-auto flex shrink-0 rounded-full bg-surface-2 p-0.5 text-xs font-medium" role="tablist" aria-label="Vue">
              {([["chat", "Discussion"], ["live", "En direct"]] as const).map(([id, label]) => (
                <button key={id} type="button" role="tab" aria-selected={view === id} onClick={() => setView(id)} className={view === id ? "rounded-full bg-white px-2.5 py-1 text-slate-900 shadow-sm" : "rounded-full px-2.5 py-1 text-slate-500 hover:text-slate-900"}>
                  {label}
                </button>
              ))}
            </div>
          </header>
          {view === "live" && <div data-assistant-live className="min-h-0 flex-1 bg-background"><AgentActivity compact /></div>}
          {view === "chat" && (<>
          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3 text-sm">
            {!messages.length && <p className="text-slate-500">Collez un IBAN, une adresse ou un numéro à vérifier, ou posez une question.</p>}
            {messages.map((m) => (
              <div key={m.id} className={m.role === "user" ? "ml-8 rounded-2xl rounded-br-md bg-brand-600 px-3 py-2 text-white" : "mr-4 rounded-2xl rounded-bl-md bg-surface-2 px-3 py-2 text-slate-800"}>
                <p className="whitespace-pre-line">{m.body}</p>
                {m.channel === "whatsapp" && <p className="mt-1 text-[10px] opacity-70">sur WhatsApp</p>}
                {m.links?.map((l) => (
                  <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="mt-2 inline-block text-xs font-medium text-brand-700 hover:underline">{l.label} →</Link>
                ))}
              </div>
            ))}
            {pending && <p className="text-xs text-slate-500" data-assistant-pending>L&apos;assistant réfléchit…</p>}
            <div ref={end} />
          </div>
          {!pending && (
            <div className="flex gap-1.5 overflow-x-auto px-4 pb-2">
              {SUGGESTIONS.map((s) => (
                <button key={s} type="button" onClick={() => send(s)} className="shrink-0 rounded-full bg-surface-2 px-3 py-1 text-xs text-slate-700 hover:bg-brand-50">{s}</button>
              ))}
            </div>
          )}
          <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex gap-2 border-t p-3">
            <label htmlFor="assistant-input" className="sr-only">Votre question</label>
            <input id="assistant-input" value={input} onChange={(e) => setInput(e.target.value)} maxLength={500} placeholder="Votre question…" className="flex-1 rounded-2xl border-0 px-3 py-2 text-sm ring-1 ring-slate-200 focus:ring-2 focus:ring-brand-600" />
            <button disabled={pending || !input.trim()} aria-label="Envoyer" className="grid h-10 w-10 place-items-center rounded-2xl bg-slate-900 text-white disabled:opacity-40"><Send className="h-4 w-4" /></button>
          </form>
          </>)}
        </section>
      )}
    </>
  );
}
