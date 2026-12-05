"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AlertTriangle, BadgeCheck, CheckCircle2, ClipboardPaste, Flag, Loader2, Phone, ScanSearch, ShieldAlert, ShieldCheck, X } from "lucide-react";
import { verifyIdentifier } from "./actions";
import { cn } from "@/components/ui";

const TONE = {
  danger: { box: "bg-red-600 text-white", icon: ShieldAlert, ring: "ring-red-200" },
  caution: { box: "bg-amber-500 text-white", icon: AlertTriangle, ring: "ring-amber-200" },
  ok: { box: "bg-emerald-600 text-white", icon: ShieldCheck, ring: "ring-emerald-200" },
} as const;
const KIND_LABEL = { iban: "IBAN", email: "Adresse mail", domain: "Site / domaine", phone: "Téléphone" } as const;

export function VerifyScreen({ initial, examples }: { initial: string; examples: { label: string; value: string }[] }) {
  const [state, action, pending] = useActionState(verifyIdentifier, undefined);
  const [value, setValue] = useState(initial);
  const formRef = useRef<HTMLFormElement>(null);

  // Arrivée avec ?q= (partage, raccourci) : vérification immédiate
  useEffect(() => {
    if (initial) formRef.current?.requestSubmit();
  }, [initial]);

  const submitWith = (v: string) => {
    setValue(v);
    requestAnimationFrame(() => formRef.current?.requestSubmit());
  };
  const paste = async () => {
    try {
      const t = (await navigator.clipboard.readText()).trim();
      if (t) submitWith(t);
    } catch {
      /* presse-papiers refusé : l'utilisateur colle à la main */
    }
  };

  const r = state?.result;
  const T = r ? TONE[r.verdict] : null;

  return (
    <div className="mx-auto flex min-h-full max-w-xl flex-col px-4 py-5 sm:py-8">
      <h1 className="text-2xl font-semibold tracking-tight">Vérifier</h1>
      <p className="mt-1 text-sm text-slate-500">Un IBAN, une adresse mail, un numéro ou un site : savoir avant de payer ou de répondre.</p>

      <form ref={formRef} action={action} className="mt-5">
        <div className="flex items-center gap-2 rounded-2xl bg-white p-2 shadow-sm ring-1 ring-slate-200 focus-within:ring-2 focus-within:ring-brand-500">
          <ScanSearch className="ml-2 h-5 w-5 shrink-0 text-slate-400" />
          <input
            name="q"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="search"
            placeholder="FR76…, prenom@entreprise.fr, 06…"
            aria-label="Identifiant à vérifier"
            className="min-w-0 flex-1 bg-transparent py-2 text-base outline-none"
          />
          {value && (
            <button type="button" onClick={() => setValue("")} className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100" aria-label="Effacer">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button type="button" onClick={paste} className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-white text-sm font-medium text-slate-700 ring-1 ring-slate-200 active:scale-[0.98]">
            <ClipboardPaste className="h-4 w-4" /> Coller
          </button>
          <button disabled={pending || !value.trim()} className={cn("flex h-12 items-center justify-center gap-2 rounded-2xl bg-brand-600 text-sm font-semibold text-white shadow-soft transition disabled:opacity-50 active:scale-[0.98]", pending && "shine")}>
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />} Vérifier
          </button>
        </div>
      </form>

      {state?.error && <p role="alert" className="enter mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800">{state.error}</p>}

      {/* Verdict */}
      {r && T && (
        <section key={`${r.display}-${r.verdict}`} aria-live="polite" className={cn("pop mt-6 overflow-hidden rounded-3xl bg-white shadow-sm ring-1", T.ring)}>
          <div className={cn("flex items-start gap-3 px-5 py-5", T.box)}>
            <span className={cn("mt-0.5 shrink-0 rounded-full", r.verdict === "danger" && "halo")}><T.icon className="h-7 w-7" /></span>
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wide opacity-80">{KIND_LABEL[r.kind]}</p>
              <p className="break-all font-mono text-sm opacity-90">{r.display}</p>
              <p className="mt-1 text-xl font-semibold leading-snug">{r.title}</p>
            </div>
          </div>
          <ul className="stagger space-y-2.5 px-5 py-4">
            {r.reasons.map((x, i) => (
              <li key={i} className="flex items-start gap-2.5 text-[15px] leading-snug text-slate-700">
                {x.tone === "ok" ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> : <AlertTriangle className={cn("mt-0.5 h-4 w-4 shrink-0", x.tone === "bad" ? "text-red-600" : "text-amber-500")} />}
                {x.text}
              </li>
            ))}
          </ul>
          {r.owner && (
            <p className="mx-5 mb-4 flex items-center gap-2 rounded-2xl bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
              <BadgeCheck className="h-4 w-4 shrink-0" /> {r.owner.name} · certifiée niveau {r.owner.level}
              {r.owner.slug && <Link href={`/v/${r.owner.slug}`} className="ml-auto text-xs font-medium underline">Fiche</Link>}
            </p>
          )}
          {/* Actions : grandes, à portée de pouce */}
          <div className="grid gap-2 border-t border-slate-100 p-4">
            {r.callback && r.verdict !== "ok" && (
              <a href={`tel:${r.callback.phone.replace(/\s/g, "")}`} className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-brand-600 text-sm font-semibold text-white active:scale-[0.98]">
                <Phone className="h-4 w-4" /> Appeler {r.callback.name} · {r.callback.phone}
              </a>
            )}
            {r.callback && r.verdict !== "ok" && <p className="-mt-1 text-center text-xs text-slate-500">Numéro de confiance enregistré, jamais celui du message.</p>}
            {r.verdict !== "ok" && (
              <Link href={`/protection?q=${encodeURIComponent(r.display.replace(/\s/g, ""))}`} className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-white text-sm font-medium text-slate-700 ring-1 ring-slate-200 active:scale-[0.98]">
                <Flag className="h-4 w-4" /> Signaler au réseau
              </Link>
            )}
            {r.counterparty && (
              <Link href={`/partenaires?id=${r.counterparty.id}`} className="flex h-11 items-center justify-center text-sm font-medium text-brand-700">
                Voir la fiche de {r.counterparty.name}
              </Link>
            )}
          </div>
        </section>
      )}

      {/* Exemples (démo) */}
      {!r && examples.length > 0 && (
        <div className="mt-8">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Essayer avec la démo</p>
          <div className="grid gap-2">
            {examples.map((e) => (
              <button key={e.value} type="button" onClick={() => submitWith(e.value)} className="flex items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3 text-left ring-1 ring-slate-200 active:scale-[0.99]">
                <span className="text-sm font-medium text-slate-800">{e.label}</span>
                <span className="truncate font-mono text-xs text-slate-500">{e.value}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
