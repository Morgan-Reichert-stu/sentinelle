"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { CheckCircle2, Eye, Loader2, Lock, ShieldCheck, Undo2, X } from "lucide-react";
import { toast } from "sonner";
import { LogoMark } from "@/components/logo";
import { cn, DemoTag } from "@/components/ui";
import { connectDemo } from "./actions";

/**
 * ASSISTANT D'AJOUT DE CONNECTEUR (simulé pour la démo) :
 *  1. ce que Sentinelle lira, et ce qu'il ne fera jamais ;
 *  2. autorisation par l'administrateur de l'outil (simulée, sans imiter l'écran de l'éditeur) ;
 *  3. première synchronisation, avec les compteurs qui défilent ;
 *  4. résultat : ce qui est désormais protégé.
 */
export type ConnectorKind = "mail" | "calendar" | "hr" | "crm" | "bank" | "accounting";

const PLAN: Record<ConnectorKind, { reads: string[]; sync: { label: string; key: string; to: number }[]; outcome: string; next: { href: string; label: string } }> = {
  mail: {
    reads: ["Les mails reçus : expéditeur, objet, contenu et en-têtes d'authentification", "Les pièces jointes de type facture ou RIB, pour en extraire l'IBAN"],
    sync: [
      { label: "Boîtes de l'équipe", key: "mailboxes", to: 6 },
      { label: "Mails des 90 derniers jours", key: "emails", to: 4812 },
      { label: "Expéditeurs reconnus comme partenaires", key: "senders", to: 37 },
      { label: "Mails suspects retrouvés dans l'historique", key: "suspects", to: 3 },
    ],
    outcome: "Chaque nouveau mail est analysé à son arrivée. Le bandeau Sentinelle s'affiche dans les mails suspects.",
    next: { href: "/a-traiter", label: "Voir À traiter" },
  },
  calendar: {
    reads: ["Les absences, congés et déplacements de l'équipe", "Les créneaux occupés, sans le contenu des réunions"],
    sync: [
      { label: "Agendas de l'équipe", key: "calendars", to: 6 },
      { label: "Absences et déplacements à venir", key: "absences", to: 14 },
    ],
    outcome: "Une demande urgente « de la direction » pendant ses congés devient un signal fort (fraude au président).",
    next: { href: "/settings/equipe", label: "Voir l'équipe" },
  },
  hr: {
    reads: ["Les arrivées, départs et changements de poste", "Les congés validés"],
    sync: [
      { label: "Salariés", key: "employees", to: 23 },
      { label: "Congés validés", key: "leaves", to: 41 },
    ],
    outcome: "Un départ coupe l'accès à Sentinelle ; les alertes d'une personne absente vont à son responsable.",
    next: { href: "/settings/equipe", label: "Voir l'équipe" },
  },
  crm: {
    reads: ["Les entreprises clientes et fournisseurs", "Les contacts et leurs numéros"],
    sync: [
      { label: "Entreprises", key: "companies", to: 186 },
      { label: "Contacts", key: "contacts", to: 412 },
      { label: "Rapprochées par SIREN", key: "matched", to: 151 },
      { label: "Déjà certifiées sur le réseau", key: "certified", to: 9 },
    ],
    outcome: "Vos interlocuteurs de confiance sont connus : un mail d'un inconnu qui se fait passer pour eux sera repéré.",
    next: { href: "/partenaires", label: "Voir mes partenaires" },
  },
  bank: {
    reads: ["Les opérations de vos comptes, en lecture seule (DSP2)", "Les IBAN des bénéficiaires de vos virements"],
    sync: [
      { label: "Comptes bancaires", key: "accounts", to: 2 },
      { label: "Opérations sur 12 mois", key: "transactions", to: 1934 },
      { label: "Bénéficiaires et IBAN", key: "ibans", to: 58 },
      { label: "Habitudes de paiement calculées", key: "profiles", to: 41 },
    ],
    outcome: "Un virement vers un IBAN inhabituel ou d'un montant anormal déclenche une vérification avant l'envoi.",
    next: { href: "/a-traiter", label: "Voir À traiter" },
  },
  accounting: {
    reads: ["Les fournisseurs et leurs coordonnées bancaires", "Les factures reçues et leurs échéances"],
    sync: [
      { label: "Fournisseurs", key: "suppliers", to: 74 },
      { label: "IBAN enregistrés", key: "ibans", to: 61 },
      { label: "Factures sur 12 mois", key: "invoices", to: 1286 },
      { label: "Déjà certifiés sur le réseau", key: "certified", to: 7 },
    ],
    outcome: "Chaque facture est comparée à l'IBAN certifié du fournisseur : un faux RIB est repéré avant le paiement.",
    next: { href: "/partenaires", label: "Voir mes partenaires" },
  },
};

type Step = "intro" | "auth" | "sync" | "done";

export function ConnectButton({ provider, name, kind, connected, logos }: { provider: string; name: string; kind: ConnectorKind; connected?: boolean; logos?: ReactNode[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)} className={cn("rounded-full px-3 py-1 text-xs font-medium ring-1 transition", connected ? "text-slate-600 ring-slate-200 hover:bg-slate-50" : "text-brand-700 ring-brand-200 hover:bg-brand-50")}>
        {connected ? "Resynchroniser" : "Connecter"}
      </button>
      {open && <Wizard provider={provider} name={name} kind={kind} logos={logos} onClose={() => setOpen(false)} />}
    </>
  );
}

function Wizard({ provider, name: group, kind, logos = [], onClose }: { provider: string; name: string; kind: ConnectorKind; logos?: ReactNode[]; onClose: () => void }) {
  const plan = PLAN[kind];
  // Carte qui regroupe plusieurs outils (« Sage, Cegid, EBP ») : on choisit le sien
  const tools = group.split(/\s*(?:,|\s\/\s)\s*/).filter(Boolean);
  const [name, setName] = useState(tools[0]);
  // Logos rendus côté serveur, dans l'ordre des outils (un seul logo pour « Microsoft 365 / Outlook »)
  const logoFor = (t: string) => logos[tools.indexOf(t)] ?? (logos.length === 1 ? logos[0] : null);
  const [step, setStep] = useState<Step>("intro");
  const [progress, setProgress] = useState(0); // 0 → 1 sur toute la synchro

  // Échap ferme l'assistant (sauf pendant la synchronisation)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && step !== "sync" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step, onClose]);

  // Autorisation simulée, puis synchronisation animée (≈ 4 s)
  useEffect(() => {
    if (step === "auth") {
      const t = setTimeout(() => setStep("sync"), 1600);
      return () => clearTimeout(t);
    }
    if (step === "sync") {
      const start = performance.now();
      let raf = 0;
      const tick = (now: number) => {
        const p = Math.min(1, (now - start) / 4200);
        setProgress(p);
        if (p < 1) raf = requestAnimationFrame(tick);
        else {
          const stats = Object.fromEntries(plan.sync.map((s) => [s.key, s.to]));
          connectDemo({ provider, label: name, stats }).then((r) => {
            if ("error" in r && r.error) toast.error(r.error);
            setStep("done");
          });
        }
      };
      raf = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(raf);
    }
  }, [step, plan, provider, name]);

  const n = plan.sync.length;
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/40 p-3 backdrop-blur-sm sm:items-center" role="dialog" aria-modal aria-label={`Connecter ${name}`}>
      <div className="pop w-full max-w-md overflow-hidden rounded-xl bg-white shadow-2xl">
        {/* En-tête : Sentinelle ↔ outil */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50"><LogoMark className="h-5" /></span>
            <span className={cn("flex gap-1", step === "auth" || step === "sync" ? "text-brand-500" : "text-slate-300")}>
              {[0, 1, 2].map((i) => <span key={i} className={cn("h-1.5 w-1.5 rounded-full bg-current", (step === "auth" || step === "sync") && "animate-pulse")} style={{ animationDelay: `${i * 150}ms` }} />)}
            </span>
            {logoFor(name) ? (
              <span key={name} className="pop flex h-9 w-9 items-center justify-center rounded-xl bg-white ring-1 ring-slate-200 [&_img]:h-5 [&_img]:w-5 [&_svg]:h-5 [&_svg]:w-5">{logoFor(name)}</span>
            ) : (
              <span className="flex h-9 min-w-9 items-center justify-center rounded-xl bg-slate-100 px-2 text-xs font-bold text-slate-600">{initials(name)}</span>
            )}
          </div>
          {step !== "sync" && (
            <button onClick={onClose} className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100" aria-label="Fermer"><X className="h-4 w-4" /></button>
          )}
        </div>

        <div className="px-6 py-5">
          {step === "intro" && (
            <div className="enter space-y-4">
              <div>
                <p className="text-lg font-semibold tracking-tight">Connecter {name}</p>
                <p className="mt-1 text-sm text-slate-500">Démonstration du parcours : aucune connexion réelle à {name}.</p>
              </div>
              {tools.length > 1 && (
                <div>
                  <p className="mb-1.5 text-[13px] font-semibold text-slate-500">Votre outil</p>
                  <div className="flex flex-wrap gap-1.5">
                    {tools.map((t) => (
                      <button key={t} type="button" onClick={() => setName(t)} aria-pressed={t === name} className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm ring-1 transition [&_img]:h-3.5 [&_img]:w-3.5 [&_svg]:h-3.5 [&_svg]:w-3.5", t === name ? "bg-brand-50 font-medium text-brand-800 ring-brand-500" : "text-slate-700 ring-slate-200 hover:bg-slate-50")}>
                        {logos.length > 1 && logoFor(t)}{t}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <div className="rounded-xl bg-surface-2/70 p-4">
                <p className="mb-2 text-[13px] font-semibold text-slate-500">Sentinelle pourra lire</p>
                <ul className="space-y-1.5 text-sm text-slate-700">
                  {plan.reads.map((r) => <li key={r} className="flex gap-2"><Eye className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" /> {r}</li>)}
                </ul>
              </div>
              <ul className="grid grid-cols-3 gap-2 text-center text-[11px] text-slate-600">
                <li className="rounded-xl bg-emerald-50 px-2 py-2 text-emerald-800"><Eye className="mx-auto mb-1 h-4 w-4" />Lecture seule</li>
                <li className="rounded-xl bg-emerald-50 px-2 py-2 text-emerald-800"><ShieldCheck className="mx-auto mb-1 h-4 w-4" />Aucune action à votre place</li>
                <li className="rounded-xl bg-emerald-50 px-2 py-2 text-emerald-800"><Undo2 className="mx-auto mb-1 h-4 w-4" />Révocable à tout moment</li>
              </ul>
              <button onClick={() => setStep("auth")} className="h-11 w-full rounded-xl bg-brand-600 font-semibold text-white transition hover:bg-brand-700 active:scale-[0.98]">
                Autoriser l&apos;accès
              </button>
              <p className="flex items-center justify-center gap-1.5 text-xs text-slate-500"><DemoTag /> Aucune connexion réelle à {name}.</p>
            </div>
          )}

          {step === "auth" && (
            <div className="enter py-6 text-center">
              <Lock className="mx-auto h-10 w-10 text-brand-600" />
              <p className="mt-3 font-semibold">Autorisation en cours…</p>
              <p className="mt-1 text-sm text-slate-500">Validation par l&apos;administrateur de {name}. <DemoTag /></p>
              <Loader2 className="mx-auto mt-4 h-5 w-5 animate-spin text-slate-400" />
            </div>
          )}

          {(step === "sync" || step === "done") && (
            <div className="enter space-y-4">
              <div>
                <p className="text-lg font-semibold tracking-tight">{step === "done" ? `${name} : connexion simulée` : "Première synchronisation (simulée)…"}</p>
                <p className="mt-1 text-sm text-slate-500">{step === "done" ? "Démonstration : aucune donnée n'a été lue, les chiffres ci-dessous sont fictifs." : "Démonstration : lecture et rapprochement simulés, chiffres fictifs."}</p>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                <div className={cn("h-full rounded-full transition-[width] duration-100", step === "done" ? "bg-emerald-500" : "bg-brand-600")} style={{ width: `${Math.round(progress * 100)}%` }} />
              </div>
              <ul className="space-y-2">
                {plan.sync.map((s, i) => {
                  // Chaque ligne avance pendant sa tranche de temps
                  const local = Math.max(0, Math.min(1, progress * n - i));
                  const value = Math.round(s.to * easeOut(local));
                  const finished = local >= 1;
                  return (
                    <li key={s.key} className={cn("flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition", local > 0 ? "bg-surface-2/70" : "opacity-40")}>
                      {finished ? <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" /> : local > 0 ? <Loader2 className="h-4 w-4 shrink-0 animate-spin text-brand-600" /> : <span className="h-4 w-4 shrink-0 rounded-full border-2 border-slate-200" />}
                      <span className="flex-1 text-slate-700">{s.label}</span>
                      <span className="font-semibold tabular-nums text-slate-900">{value.toLocaleString("fr-FR")}</span>
                    </li>
                  );
                })}
              </ul>
              {step === "done" && (
                <>
                  <p className="pop rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900">{plan.outcome}</p>
                  <div className="grid grid-cols-2 gap-2">
                    <button onClick={onClose} className="h-11 rounded-xl text-sm font-medium text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50">Fermer</button>
                    <Link href={plan.next.href} onClick={onClose} className="flex h-11 items-center justify-center rounded-xl bg-brand-600 text-sm font-semibold text-white hover:bg-brand-700">{plan.next.label}</Link>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const initials = (name: string) => name.split(/[\s/,]+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
