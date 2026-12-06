"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ArrowRight, Loader2, MessageCircle, Send, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { askAssistant } from "./actions";

/**
 * ASSISTANT SENTINELLE (bulle en bas à droite) : répond, vérifie, oriente et ouvre les pages.
 * Il ne fait rien à la place de la personne : il propose, elle clique.
 * La conversation reste dans l'onglet (sessionStorage), rien n'est conservé côté serveur.
 */
type Link = { label: string; href: string };
type Msg = { role: "user" | "assistant"; text: string; links?: Link[] };

const KEY = "sentinelle_assistant";
const START = ["Qu'est-ce qui m'attend ?", "Vérifier un IBAN", "Comment inviter un fournisseur ?", "J'ai payé un fraudeur"];

export function Assistant({ firstName }: { firstName: string }) {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>(START);
  const [text, setText] = useState("");
  const [pending, start] = useTransition();
  const pathname = usePathname();
  const router = useRouter();
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(KEY) ?? "null");
      if (saved?.msgs) setTimeout(() => setMsgs(saved.msgs), 0);
    } catch {}
  }, []);
  useEffect(() => {
    try { sessionStorage.setItem(KEY, JSON.stringify({ msgs: msgs.slice(-20) })); } catch {}
    endRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [msgs, pending]);
  useEffect(() => { if (open) inputRef.current?.focus(); }, [open]);

  function ask(q: string) {
    const question = q.trim();
    if (!question || pending) return;
    const next: Msg[] = [...msgs, { role: "user", text: question }];
    setMsgs(next);
    setText("");
    start(async () => {
      const a = await askAssistant({ history: next.slice(-10).map((m) => ({ role: m.role, text: m.text })), pathname });
      setMsgs((m) => [...m, { role: "assistant", text: a.text, links: a.links }]);
      if (a.suggestions.length) setSuggestions(a.suggestions);
      if (a.navigate) router.push(a.navigate);
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={open ? "Fermer l'assistant" : "Ouvrir l'assistant"}
        className="fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom))] right-4 z-40 flex h-12 items-center gap-2 rounded-full bg-brand-700 px-4 text-sm font-semibold text-white shadow-lg transition-colors hover:bg-brand-800 lg:bottom-6 lg:right-6"
      >
        {open ? <X className="h-5 w-5" /> : <MessageCircle className="h-5 w-5" />}
        <span className="hidden sm:inline">{open ? "Fermer" : "Assistant"}</span>
      </button>

      {open && (
        <div role="dialog" aria-label="Assistant Sentinelle" className="fixed inset-x-3 bottom-[calc(9rem+env(safe-area-inset-bottom))] top-20 z-40 flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl animate-in fade-in-0 slide-in-from-bottom-2 duration-150 sm:inset-x-auto sm:right-6 sm:w-[400px] lg:bottom-20 lg:top-auto lg:h-[min(620px,calc(100dvh-8rem))]">
          <header className="border-b border-slate-200 px-4 py-3">
            <p className="text-sm font-semibold text-slate-900">Assistant Sentinelle</p>
            <p className="text-xs text-slate-500">Il conseille et vous oriente ; les décisions restent les vôtres.</p>
          </header>

          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {!msgs.length && (
              <p className="text-sm text-slate-700">
                Bonjour {firstName}. Posez une question, collez un IBAN, une adresse ou un numéro à vérifier, ou dites-moi ce que vous voulez faire : je vous y emmène.
              </p>
            )}
            {msgs.map((m, i) => (
              <div key={i} className={cn("flex flex-col", m.role === "user" ? "items-end" : "items-start")}>
                <p className={cn("max-w-[88%] whitespace-pre-line rounded-lg px-3 py-2 text-sm leading-relaxed", m.role === "user" ? "bg-brand-700 text-white" : "bg-slate-100 text-slate-800")}>{m.text}</p>
                {!!m.links?.length && (
                  <div className="mt-1.5 flex max-w-[88%] flex-wrap gap-1.5">
                    {m.links.map((l) => (
                      <button key={l.href} type="button" onClick={() => router.push(l.href)} className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-brand-700 transition-colors hover:bg-slate-50">
                        {l.label} <ArrowRight className="h-3 w-3" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {pending && (
              <p className="flex items-center gap-2 text-sm text-slate-500"><Loader2 className="h-4 w-4 animate-spin" /> Je regarde…</p>
            )}
            <div ref={endRef} />
          </div>

          {!pending && (
            <div className="flex gap-1.5 overflow-x-auto border-t border-slate-100 px-4 py-2 [scrollbar-width:none]">
              {suggestions.map((s) => (
                <button key={s} type="button" onClick={() => ask(s)} className="shrink-0 whitespace-nowrap rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-200">
                  {s}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={(e) => { e.preventDefault(); ask(text); }} className="flex items-end gap-2 border-t border-slate-200 p-3">
            <label htmlFor="assistant-input" className="sr-only">Votre question</label>
            <textarea
              id="assistant-input"
              ref={inputRef}
              rows={1}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ask(text); } }}
              placeholder="Votre question…"
              className="max-h-28 min-h-10 flex-1 resize-none rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus-visible:border-brand-600 focus-visible:ring-2 focus-visible:ring-brand-600/20"
            />
            <button disabled={pending || !text.trim()} aria-label="Envoyer" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-brand-700 text-white transition-colors hover:bg-brand-800 disabled:opacity-50">
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
